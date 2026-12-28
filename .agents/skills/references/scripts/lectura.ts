// El artículo como lo lee una persona: sin YAML, identificadores ni marcas.
// Uso: node .agents/skills/references/scripts/lectura.ts Gen.1.6 [--medidas]
// Con --medidas muestra los números de la guía editorial en lugar del texto.
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { analizarEnLinea } from "../../../../src/dominio/en-linea.ts";
import { transliterarPalabra } from "../../../../src/dominio/derivacion/transliteracion.ts";
import { formatearOsis, parsearOsis } from "../../../../src/dominio/osis.ts";
import type { Comentario } from "../../../../src/contratos/comentario.ts";
import { cargarRepositorio } from "../../../../src/validacion/archivos.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { medidas: { type: "boolean" } },
});
const osis = positionals[0];
const repo = cargarRepositorio(".");
const pieza = [...repo.redaccion.values()].find(
  (c): c is Comentario => "ancla" in c && c.ancla === osis,
);
const ficha = repo.fichas.find((f) => f.pagina === osis);
if (!pieza || !ficha) {
  console.error(
    `Falta el comentario o la ficha de ${osis}, o no cumplen su contrato. Ejecuta npm run validar.`,
  );
  process.exit(1);
}

type Afirmacion = NonNullable<Comentario["secciones"]["explicacion"]>[number];
const nombre = (ref: string) => {
  const { inicio, fin } = parsearOsis(ref, repo.canon);
  const libro = repo.canon.libros.find((l) => l.osis === inicio.libro)!.nombre;
  const lugar = (r: typeof inicio) =>
    [r.capitulo, r.versiculo].filter(Boolean).join(":");
  const desde = `${libro} ${lugar(inicio)}`.trim();
  if (formatearOsis(inicio) === formatearOsis(fin)) return desde;
  return `${desde}-${inicio.capitulo === fin.capitulo ? fin.versiculo : lugar(fin)}`;
};
const plano = (texto: string) =>
  analizarEnLinea(texto)
    .map((f) => (f.tipo === "ref" ? nombre(f.texto) : f.texto))
    .join("");

const { palabras: analisis = [], ...resto } = pieza.secciones;
const orden: [string, string][] = [
  ["explicacion", "Explicación"],
  ["preguntas", "Preguntas frecuentes"],
  ["palabras", "Palabra por palabra"],
  ["notasLinguisticas", "Notas lingüísticas"],
  ["contexto", "Contexto"],
  ["sucesos", "Sucesos"],
  ["profecia", "Profecía"],
  ["otrasLecturas", "Otras lecturas"],
];
const grupos = resto as Record<string, Afirmacion[] | undefined>;
const hebreas = new Map(
  (repo.interlineales.get(osis)?.palabras ?? []).map((p) => [p.idOrigen, p]),
);
const de = (seccion: string) =>
  seccion === "palabras"
    ? analisis.flatMap((p) => p.afirmaciones)
    : (grupos[seccion] ?? []);
const contar = (texto: string) => texto.split(/\s+/u).filter(Boolean).length;

if (values.medidas) {
  let total = 0;
  for (const [seccion, titulo] of orden) {
    const lista = de(seccion).map((a) => contar(plano(a.texto)));
    const suma = lista.reduce((a, b) => a + b, 0);
    total += suma;
    console.log(
      `${titulo}: ${lista.length} afirmaciones, ${suma} palabras, la más larga ${Math.max(0, ...lista)}`,
    );
    for (const [i, n] of lista.entries())
      if (n > 55)
        console.log(
          `  Pasa de 55 palabras: ${seccion}, afirmación ${i} (${n})`,
        );
  }
  console.log(`Total: ${total} palabras`);
  console.log(
    `Título: ${ficha.titulo.length}/60 · Descripción: ${ficha.descripcion.length}/155 (mínimo 120)`,
  );
  const fuentes = pieza.fuentes.map((id) => repo.fuentes.get(id)!);
  console.log(
    `Fuentes: ${fuentes.length}, sin verificar por una persona ${fuentes.filter((f) => !f.verificadaPor).length}`,
  );
  const uso = new Map<string, number>();
  for (const [seccion] of orden)
    for (const a of de(seccion))
      for (const { id } of a.fuentes ?? []) uso.set(id, (uso.get(id) ?? 0) + 1);
  for (const [id, veces] of [...uso].sort((a, b) => b[1] - a[1]))
    console.log(`  ${id}: ${veces}`);
} else {
  const linea = (texto = "") => console.log(texto);
  linea(`TÍTULO EN EL BUSCADOR: ${ficha.titulo}`);
  linea(`DESCRIPCIÓN EN EL BUSCADOR: ${ficha.descripcion}\n`);
  linea(`${nombre(osis)}: ${repo.lectura.get(osis) ?? ""}`);
  for (const [seccion, titulo] of orden) {
    if (!de(seccion).length) continue;
    linea(`\n## ${titulo}`);
    const bloques: [string | undefined, Afirmacion[]][] =
      seccion === "palabras"
        ? analisis.map((p) => {
            const h = hebreas.get(p.idOrigen);
            const he = h?.superficie.replace(/[\u0591-\u05af]/gu, "");
            return [h && `${he} · ${transliterarPalabra(h)}`, p.afirmaciones];
          })
        : [[undefined, de(seccion)]];
    for (const [cabecera, afirmaciones] of bloques) {
      if (cabecera) linea(`\n[${cabecera}]`);
      for (const a of afirmaciones) {
        linea();
        if (a.subtitulo) linea(`### ${plano(a.subtitulo)}`);
        linea(plano(a.texto));
      }
    }
  }
  const cruzadas = repo.referencias.filter((r) => r.origen === osis);
  if (cruzadas.length) linea("\n## Referencias cruzadas\n");
  for (const r of cruzadas)
    linea(`- ${nombre(r.destino)}. ${r.nota ?? "[SIN NOTA]"}`);
}
if (!existsSync(`content/glosas/${osis}.json`))
  console.error(`Aviso: ${osis} todavía no tiene glosas en el repo.`);
