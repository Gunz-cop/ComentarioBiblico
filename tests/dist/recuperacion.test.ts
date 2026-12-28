import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { esquemaComentario } from "../../src/contratos/comentario.ts";
import { esquemaFuente } from "../../src/contratos/fuentes.ts";
import { analizarEnLinea } from "../../src/dominio/en-linea.ts";
import { leerArchivo } from "../../src/validacion/archivos.ts";
import { leerPaginas, textoPlano } from "../fixtures/leer-dist.ts";

// Recorre el sitio como un agente sin JavaScript: llms.txt, capítulo, comentario.
// Las preguntas y sus resultados se explican en docs/pruebas/F4-recuperacion.md.
const omitir =
  process.env.SITIO_MODO !== "test" &&
  "Solo la compilación de prueba incluye los borradores.";
const paginas = new Map(
  (await leerPaginas("dist")).map(({ ruta, html }) => [ruta, html]),
);
function abrir(enlace: string) {
  const html = paginas.get(new URL(enlace, "https://example.invalid").pathname);
  assert.ok(html, "No existe " + enlace);
  return html;
}
async function abrirComentario(versiculo: number) {
  const llms = await readFile("dist/llms.txt", "utf8");
  const capitulo = /\[Génesis 1\]\((.*?)\)/.exec(llms)?.[1];
  assert.ok(capitulo);
  const lectura = new RegExp(
    `<article[^>]* id="v${versiculo}".*?</article>`,
    "s",
  ).exec(abrir(capitulo))?.[0];
  const enlace = /<a href="([^"#]+)">Comentario<\/a>/.exec(lectura ?? "")?.[1];
  assert.ok(enlace);
  return abrir(enlace);
}
const mostrar = (pregunta: string, ...hallado: string[]) =>
  console.log([pregunta, ...hallado].join("\n   "));

for (const [versiculo, texto] of [
  [1, "En el principio creó Dios los cielos y la tierra."],
  [3, "Y dijo Dios: Sea la luz: y fue la luz."],
] as const) {
  test(
    `cita exacta: ¿qué dice Génesis 1:${versiculo}?`,
    { skip: omitir },
    async () => {
      const html = await abrirComentario(versiculo);
      const cita = textoPlano(
        /<blockquote>.*?<\/blockquote>/s.exec(html)?.[0] ?? "",
      );
      const edicion = textoPlano(
        /<figcaption>.*?<\/figcaption>/s.exec(html)?.[0] ?? "",
      );
      assert.equal(cita.toLowerCase(), texto.toLowerCase());
      assert.equal(edicion, "Reina-Valera 1909, ortografía actualizada");
      mostrar(`¿Qué dice Génesis 1:${versiculo}?`, cita, edicion);
    },
  );
}

for (const [versiculo, id, pregunta, translit, analisis] of [
  [
    1,
    "Gen.1.1.2",
    "¿Qué forma verbal es «creó» en Génesis 1:1?",
    "bārāʾ",
    "Verbo Qal perfecto, 3.ª m. sg.",
  ],
  [
    1,
    "Gen.1.1.3",
    "¿«Elohim» es singular o plural en Génesis 1:1?",
    "ʾĕlōhîm",
    "Sustantivo masculino plural",
  ],
  [
    3,
    "Gen.1.3.3",
    "¿Qué forma verbal es «sea» en Génesis 1:3?",
    "yəhî",
    "Verbo Qal yusivo, 3.ª m. sg.",
  ],
] as const) {
  test("análisis morfológico: " + pregunta, { skip: omitir }, async () => {
    const html = await abrirComentario(versiculo);
    const ficha = new RegExp(
      `<details[^>]* id="${id.replaceAll(".", "\\.")}".*?</details>`,
      "s",
    ).exec(html)?.[0];
    assert.ok(ficha);
    const palabra = textoPlano(ficha);
    // Con espacios: sin ellos un agente leería «creóbārāʾ» de corrido.
    assert.ok(palabra.includes(` ${translit} `), palabra);
    assert.ok(palabra.endsWith(" " + analisis), palabra);
    mostrar(pregunta, palabra);
  });
}

for (const [versiculo, pregunta] of [
  [1, "¿Quién creó a Dios?"],
  [1, "¿Qué significa Elohim?"],
  [1, "¿Qué significa Bereshit?"],
  [3, "¿A qué luz se refiere Génesis 1:3?"],
  [3, "¿Cómo había luz si el sol aparece el cuarto día?"],
  [3, "¿Cómo es «sea la luz» en hebreo?"],
] as const) {
  test("respuesta y fuente: " + pregunta, { skip: omitir }, async () => {
    const html = await abrirComentario(versiculo);
    const seccion = /<section id="preguntas">.*?<\/section>/s.exec(html)?.[0];
    const bloque = seccion
      ?.split("<h3")
      .find((b) => textoPlano("<h3" + b).startsWith(pregunta));
    assert.ok(bloque);
    const respuesta = /<p\b.*?<\/p>/s.exec(bloque)?.[0] ?? "";
    const sinLlamadas = textoPlano(respuesta.replace(/<sup>.*?<\/sup>/gs, ""));

    // El HTML dice lo mismo que el dato, en el mismo orden.
    const dato = esquemaComentario
      .parse(
        leerArchivo(
          `content/comentarios/genesis/1/versiculos/${versiculo}.yaml`,
        ),
      )
      .secciones.preguntas?.find((p) => p.subtitulo === pregunta);
    assert.ok(dato);
    let desde = 0;
    for (const { tipo, texto } of analizarEnLinea(dato.texto)) {
      if (tipo === "ref") continue;
      const fragmento = texto.replace(/\s+/g, " ").trim();
      const posicion = sinLlamadas.indexOf(fragmento, desde);
      assert.ok(posicion >= desde, fragmento);
      desde = posicion + fragmento.length;
    }

    // Cada llamada lleva a su obra, con el lugar exacto de la cita.
    const citas = [
      ...respuesta.matchAll(
        /<a class="llamada"[^>]*href="#(fuente\d+)"[^>]*>/g,
      ),
    ].map(([etiqueta, ancla]) => {
      const obra = new RegExp(`<li id="${ancla}">.*?</li>`, "s").exec(html);
      assert.ok(obra, ancla);
      return {
        titulo: textoPlano(/<cite>.*?<\/cite>/s.exec(obra[0])?.[0] ?? ""),
        obra: textoPlano(obra[0]),
        localizador: textoPlano(/title="([^"]*)"/.exec(etiqueta)?.[1] ?? ""),
      };
    });
    assert.deepEqual(
      citas.map(({ titulo, localizador }) => [titulo, localizador]),
      dato.fuentes!.map(({ id, localizador }) => [
        esquemaFuente.parse(leerArchivo(`data/fuentes/${id}.json`)).titulo,
        localizador ?? "",
      ]),
    );
    for (const { obra, localizador } of citas)
      assert.ok(obra.includes(localizador), localizador);
    mostrar(
      pregunta,
      sinLlamadas,
      ...citas.map((c) => `${c.titulo}, ${c.localizador}`),
    );
  });
}
