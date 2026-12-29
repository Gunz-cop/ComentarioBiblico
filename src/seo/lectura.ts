import { analizarEnLinea } from "../dominio/en-linea.ts";
import {
  articulos,
  cita,
  datos,
  fichaDe,
  rutasMarkdown,
  rutas,
} from "../dominio/paginas.ts";
import { prepararPagina } from "../dominio/preparar-pagina.ts";
import { tokensGraficos } from "../contratos/interlineal.ts";
import { LICENCIA_PROPIA } from "../dominio/identidad.ts";

export const comentarios = [...rutasMarkdown.keys()];

export function entrada(osis: string, site: URL) {
  const ficha = fichaDe(osis)!;
  const { preparado, fechaRevision } = prepararPagina(ficha);
  const html = new URL(rutas.get(osis)!, site).href;
  return {
    osis,
    cita: cita(osis).texto,
    versiculos: preparado!.versos.map((v) => v.osis),
    titulo: ficha.titulo,
    descripcion: ficha.descripcion,
    html,
    markdown: new URL(rutasMarkdown.get(osis)!, site).href,
    fechaRevision: fechaRevision ?? null,
  };
}

export function markdown(osis: string, site: URL) {
  const pieza = articulos.get(osis)!;
  const { preparado, fechaRevision } = prepararPagina(fichaDe(osis)!);
  const { versos, palabras, secciones, analisis, notas, directas, citado } =
    preparado!;
  const enlazar = (ref: string) => {
    const { texto, url } = cita(ref);
    return url ? `[${texto}](${new URL(url, site).href})` : texto;
  };
  const visible = (texto: string) => texto.replace(/[\u0591-\u05af]/gu, "");
  const prosa = (texto: string) =>
    analizarEnLinea(texto)
      .map((f) => {
        if (f.tipo === "ref") return enlazar(f.texto);
        if (f.tipo === "cursiva") return `*${f.texto}*`;
        return f.tipo === "he" ? visible(f.texto) : f.texto;
      })
      .join("");

  const bloques = [
    new URL(rutas.get(osis)!, site).href,
    "# " + cita(osis).texto,
    "## " + datos.biblia!.nombre + " (RV1909)",
    ...versos.map((v) => `> ${cita(v.osis).texto} — ${v.texto}`),
  ];
  for (const v of versos) {
    if (!v.hebreo) continue;
    bloques.push(
      "## Hebreo · " + cita(v.osis).texto,
      visible(tokensGraficos(v.hebreo.palabras).join(" ")),
      "Hebreo · transliteración · glosa editorial",
      v.hebreo.palabras
        .map(({ idOrigen }) => {
          const p = palabras.get(idOrigen)!;
          return `- ${p.he} · ${p.tr} · ${p.glosa}`;
        })
        .join("\n"),
    );
  }

  // Las llamadas y los encabezados de palabra pertenecen a las mismas
  // afirmaciones que recorre el HTML, sea cual sea el nombre de la sección.
  const terminos = new Map(analisis.map((a) => [a.afirmaciones[0], a.palabra]));
  for (const { titulo, grupo } of secciones) {
    bloques.push("## " + titulo);
    let nivel = "### ";
    for (const a of grupo) {
      const p = terminos.get(a);
      if (p) {
        bloques.push(`### ${p.he} · ${p.tr} · ${p.glosa}`);
        nivel = "#### ";
      }
      if (a.subtitulo) bloques.push(nivel + prosa(a.subtitulo));
      if (a.atribucion) bloques.push("**Atribución** · " + a.atribucion);
      const llamadas = notas.llamadas.get(a) ?? [];
      bloques.push(
        prosa(a.texto) +
          llamadas
            .map(
              ({ n, localizador }) =>
                ` [${n}${localizador ? ", " + localizador : ""}]`,
            )
            .join(""),
      );
    }
  }
  if (directas.length || citado.length) bloques.push("## Referencias cruzadas");
  for (const r of directas)
    bloques.push([enlazar(r.destino), r.nota].filter(Boolean).join(" · "));
  if (citado.length) bloques.push("### Citado en");
  for (const r of citado)
    bloques.push([enlazar(r.origen), r.nota].filter(Boolean).join(" · "));

  if (notas.bibliografia.length) bloques.push("## Fuentes");
  for (const { id, n, retornos } of notas.bibliografia) {
    const f = datos.fuentes.get(id)!;
    const obra = f.url ? `[${f.titulo}](<${f.url}>)` : f.titulo;
    bloques.push(
      [
        `[${n}] ${f.autor}. ${obra} (${f.anio})`,
        f.edicion,
        f.editorial,
        ...retornos.keys(),
      ]
        .filter(Boolean)
        .join(" · "),
    );
  }
  bloques.push(
    "## Ficha editorial",
    `Estado: ${pieza.estado}. Revisión de la página: ${fechaRevision ?? "pendiente"}. Asistencia de IA: ${pieza.asistidoPorIA ? "sí" : "no"}.`,
    datos.biblia!.procedencia.atribucion,
  );
  const original = datos.original;
  if (original && versos.some((v) => v.hebreo))
    bloques.push(
      [original.atribucion, original.licencia, original.cambios]
        .filter(Boolean)
        .join(" "),
    );
  bloques.push(LICENCIA_PROPIA);
  return bloques.join("\n\n") + "\n";
}
