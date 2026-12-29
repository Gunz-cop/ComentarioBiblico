import { agruparLecturas } from "../dominio/cuadro.ts";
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
  const {
    versos,
    palabras,
    cuadro,
    secciones,
    analisis,
    traducciones,
    lecturas,
    numeradas,
    notas,
    directas,
    citado,
  } = preparado!;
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

  if (cuadro.length) bloques.push("## Quién lo lee cómo");
  for (const { pregunta, lecturas: filas } of cuadro)
    bloques.push(
      `**${pregunta}**`,
      filas
        .map(({ numero, titulo, autores }) => {
          const quienes = autores.map(
            ({ nombre, tradicion }) =>
              `${nombre} (${tradicion ?? "por decidir"})`,
          );
          return `${numero}. ${titulo}: ${quienes.join("; ")}`;
        })
        .join("\n"),
    );

  const marcar = (llamadas: { n: number; localizador?: string }[] = []) =>
    llamadas
      .map(
        ({ n, localizador }) =>
          ` [${n}${localizador ? ", " + localizador : ""}]`,
      )
      .join("");
  const termino = (p: { he: string; tr: string; glosa: string }) =>
    `### ${p.he} · ${p.tr} · ${p.glosa}`;

  // Las secciones se recorren igual, sea cual sea su nombre. Algunas llevan
  // además algo antes de una afirmación: una palabra, sus Biblias o la
  // pregunta que comparten varias lecturas.
  const antes = new Map<object, { bloques: string[]; nivel: string }>();
  for (const { palabra, afirmaciones } of analisis)
    antes.set(afirmaciones[0], { bloques: [termino(palabra)], nivel: "#### " });
  for (const { palabra, versiones, afirmaciones } of traducciones)
    antes.set(afirmaciones[0], {
      bloques: [
        ...(palabra ? [termino(palabra)] : []),
        versiones
          .map(({ expresion, biblias, citas }) => {
            const llamadas = notas.llamadas.get(citas);
            const nombres = biblias.map(
              (nombre, i) => nombre + marcar(llamadas?.slice(i, i + 1)),
            );
            return `- «${expresion}»: ${nombres.join("; ")}`;
          })
          .join("\n"),
      ],
      nivel: "### ",
    });
  for (const { pregunta, lecturas: grupo } of agruparLecturas(lecturas))
    antes.set(grupo[0], {
      bloques: pregunta ? ["### " + pregunta] : [],
      nivel: pregunta ? "#### " : "### ",
    });
  for (const { titulo, grupo } of secciones) {
    bloques.push("## " + titulo);
    let nivel = "### ";
    for (const a of grupo) {
      const previo = antes.get(a);
      if (previo) {
        bloques.push(...previo.bloques);
        nivel = previo.nivel;
      }
      const numero = numeradas.get(a)?.numero;
      if (a.subtitulo)
        bloques.push(
          nivel + (numero ? numero + ". " : "") + prosa(a.subtitulo),
        );
      if (a.atribucion) bloques.push("**Atribución** · " + a.atribucion);
      bloques.push(prosa(a.texto) + marcar(notas.llamadas.get(a)));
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
