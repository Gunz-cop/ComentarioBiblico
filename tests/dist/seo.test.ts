import type { entrada } from "../../src/seo/lectura.ts";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { esquemaJsonLd } from "../../src/contratos/jsonld.ts";
import { NOMBRE_SITIO, URL_CANONICA } from "../../src/dominio/identidad.ts";
import { URL_DE_PRUEBA } from "../../scripts/verificar/modo.ts";
import {
  canonica,
  decodificar,
  leerJsonLd,
  leerMapa,
  leerPaginas,
  meta,
  textoPlano,
} from "../fixtures/leer-dist.ts";

const sitio = process.env.SITIO_MODO === "test" ? URL_DE_PRUEBA : URL_CANONICA;
const paginas = await leerPaginas("dist");
const url = (ruta: string) => new URL(ruta, sitio).href;

test("CA-05: el sitemap contiene exactamente las páginas compiladas", async () => {
  assert.deepEqual(
    await leerMapa("dist"),
    paginas.map(({ ruta }) => url(ruta)).sort(),
  );
});

test("CA-11 y RNF-020: metadatos completos y únicos en cada página", () => {
  assert.ok(paginas.length);
  const titulos = new Set<string>();
  const descripciones = new Set<string>();
  for (const { ruta, html } of paginas) {
    const titulo = decodificar(/<title>(.*?)<\/title>/s.exec(html)?.[1] ?? "");
    const descripcion = meta(html, "description");
    assert.ok(titulo && titulo.length <= 60, ruta);
    assert.ok(descripcion && descripcion.length <= 155, ruta);
    titulos.add(titulo);
    descripciones.add(descripcion);
    assert.match(html, /<html lang="es"/, ruta);
    assert.equal(html.match(/rel="canonical"/g)?.length, 1, ruta);
    assert.equal(canonica(html), url(ruta));
    assert.equal(meta(html, "og:title"), titulo, ruta);
    assert.equal(meta(html, "og:description"), descripcion, ruta);
    assert.equal(meta(html, "og:url"), url(ruta), ruta);
    assert.equal(meta(html, "og:site_name"), NOMBRE_SITIO, ruta);
    assert.equal(meta(html, "og:locale"), "es_LA", ruta);
  }
  assert.equal(titulos.size, paginas.length);
  assert.equal(descripciones.size, paginas.length);
});

test("CA-11 y CT-12: un JSON-LD válido y coherente con lo visible en cada página", () => {
  const rutas = new Set(paginas.map(({ ruta }) => url(ruta)));
  for (const { ruta, html } of paginas) {
    const bloques = leerJsonLd(html);
    assert.equal(bloques.length, 1, ruta);
    const [migas, articulo] = esquemaJsonLd.parse(bloques[0])["@graph"];
    const pasos = migas.itemListElement;
    assert.equal(pasos[0].item, url("/"), ruta);
    assert.equal(pasos.at(-1)!.item, url(ruta));
    for (const { item } of pasos) assert.ok(rutas.has(item), item);

    const nav = /<nav class="migas".*?<\/nav>/s.exec(html)?.[0];
    assert.equal(!nav, ruta === "/");
    if (nav) {
      const visibles = [...nav.matchAll(/<(a|span)\b[^>]*>(.*?)<\/\1>/gs)].map(
        ([, , nombre]) => textoPlano(nombre),
      );
      assert.deepEqual(
        pasos.map(({ name }) => name),
        visibles,
        ruta,
      );
    }

    // Portales e institucionales tienen un solo segmento. Libro, capítulo y versículo, más.
    const esArticulo = ruta.split("/").length > 3;
    assert.equal(!!articulo, esArticulo, ruta);
    assert.equal(
      meta(html, "og:type"),
      esArticulo ? "article" : "website",
      ruta,
    );
    if (!articulo) continue;
    assert.equal(articulo.headline, meta(html, "og:title"));
    const bibliografia = /<section id="fuentes">.*?<\/section>/s.exec(html);
    const citadas = [
      ...(bibliografia?.[0] ?? "").matchAll(/<cite>(.*?)<\/cite>/gs),
    ].map(([, titulo]) => textoPlano(titulo));
    assert.deepEqual(
      (articulo.citation ?? []).map(({ name }) => name),
      citadas,
      ruta,
    );
  }
});

test("las preguntas frecuentes van sin marcado FAQPage", () => {
  for (const { ruta, html } of paginas)
    assert.doesNotMatch(html, /FAQPage/, ruta);
});

test("robots.txt permite rastrear y anuncia un mapa del sitio que existe", async () => {
  assert.equal(
    await readFile("dist/robots.txt", "utf8"),
    `User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n\nSitemap: ${url("/sitemap-index.xml")}\n`,
  );
  assert.ok(
    (await readFile("dist/sitemap-index.xml", "utf8")).includes(
      url("/sitemap-0.xml"),
    ),
  );
});

test("CT-13: llms.txt enlaza todos los libros y capítulos, y nada que no exista", async () => {
  const llms = await readFile("dist/llms.txt", "utf8");
  assert.ok(llms.startsWith(`# ${NOMBRE_SITIO}\n\n> `));
  assert.match(llms, /\n## Metodología\n/);
  assert.match(llms, /\n## Licencias\n/);
  assert.match(
    llms,
    /- Todos los derechos reservados sobre los comentarios y las glosas\./,
  );
  const enlaces = [...llms.matchAll(/\]\((.*?)\)/g)].map(([, e]) => e);
  assert.equal(new Set(enlaces).size, enlaces.length);
  const rutas = new Set(paginas.map(({ ruta }) => url(ruta)));
  const indice = url("/agentes/v1/indice.json");
  assert.ok(enlaces.includes(indice));
  const comentarios = paginas.filter((p) => p.html.includes('class="pieza"'));
  const markdown = comentarios.map((p) =>
    url("/agentes" + p.ruta + "index.md"),
  );
  assert.ok(markdown.some((m) => enlaces.includes(m)));
  rutas.add(indice);
  for (const m of markdown) rutas.add(m);
  for (const enlace of enlaces)
    assert.ok(
      rutas.has(enlace) || enlace === url("/sitemap-index.xml"),
      enlace,
    );
  for (const { ruta } of paginas) {
    const niveles = ruta.split("/").length - 2;
    if (niveles === 2 || niveles === 3)
      assert.ok(enlaces.includes(url(ruta)), ruta);
  }
});

const todos = (html: string, patron: RegExp) =>
  [...html.matchAll(patron)].map((m) => m[1]);

/**
 * Lo que ordena la lectura en el HTML también está en el Markdown: los mismos
 * encabezados con su nivel, el cuadro de lecturas y las Biblias comparadas.
 */
function compararEstructura(html: string, md: string, ruta: string) {
  const pieza = /<article class="pieza".*?<\/article>/s.exec(html)![0];
  // El Markdown separa con un punto lo que el HTML separa con estilos.
  const sinPuntos = (texto: string) => texto.replaceAll(" · ", " ");
  const encabezados = [
    ...pieza.matchAll(/<h([2-4])\b[^>]*>(.*?)<\/h\1>/gs),
  ].map(([, n, texto]) =>
    sinPuntos("#".repeat(Number(n)) + " " + textoPlano(texto)),
  );
  assert.deepEqual(
    md
      .split("\n")
      .filter((l) => /^#{2,4} /.test(l))
      // En el HTML, el texto bíblico es una cita sin encabezado.
      .filter((l) => !l.endsWith(" (RV1909)"))
      .map((l) =>
        sinPuntos(
          l.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replaceAll("*", ""),
        ),
      ),
    encabezados,
    ruta,
  );

  const cuadro = /<section id="cuadro".*?<\/section>/s.exec(pieza)?.[0] ?? "";
  for (const tabla of todos(cuadro, /<table\b[^>]*>(.*?)<\/table>/gs)) {
    const [pregunta] = todos(tabla, /<caption\b[^>]*>(.*?)<\/caption>/gs);
    const filas = todos(tabla, /<tbody\b[^>]*>(.*?)<\/tbody>/gs).map((fila) => {
      const [lectura] = todos(fila, /<th\b[^>]*>(.*?)<\/th>/gs);
      const celdas = todos(fila, /<td\b[^>]*>(.*?)<\/td>/gs).map(textoPlano);
      const quienes = celdas.flatMap((nombre, i) =>
        i % 2 ? [] : [`${nombre} (${celdas[i + 1].toLowerCase()})`],
      );
      return `${textoPlano(lectura)}: ${quienes.join("; ")}`;
    });
    assert.ok(filas.length > 1, ruta);
    const esperado = [`**${textoPlano(pregunta)}**`, "", ...filas].join("\n");
    assert.ok(md.includes(`\n${esperado}\n`), esperado);
  }

  const sinLocalizador = md.replace(/\[(\d+), [^\]]*\]/g, "[$1]").split("\n");
  for (const lista of todos(pieza, /<ul class="versiones"[^>]*>(.*?)<\/ul>/gs))
    for (const version of todos(lista, /<li\b[^>]*>(.*?)<\/li>/gs)) {
      const [expresion] = todos(version, /<strong\b[^>]*>(.*?)<\/strong>/gs);
      const biblias = todos(version, /<div\b[^>]*>(.*?)<\/div>/gs);
      assert.ok(biblias.length, ruta);
      const esperado = `- ${textoPlano(expresion)}: ${biblias.map(textoPlano).join("; ")}`;
      assert.ok(sinLocalizador.includes(esperado), esperado);
    }
}

test("CT-13: todo el Markdown está bajo /agentes/ y es el que anuncia el índice", async () => {
  const indice = JSON.parse(
    await readFile("dist/agentes/v1/indice.json", "utf8"),
  ) as ReturnType<typeof entrada>[];
  const archivos = (await readdir("dist", { recursive: true }))
    .map((a) => "/" + a.replaceAll("\\", "/"))
    .filter((a) => a.endsWith(".md"));
  assert.ok(archivos.length > 0);
  for (const a of archivos) assert.match(a, /^\/agentes\//);
  assert.deepEqual(
    archivos.map(url).sort(),
    indice.map((e) => e.markdown).sort(),
  );
});

test("CT-13: índice, HTML y Markdown coinciden artículo por artículo", async () => {
  const indice = JSON.parse(
    await readFile("dist/agentes/v1/indice.json", "utf8"),
  ) as ReturnType<typeof entrada>[];
  const mapa = await readFile("dist/sitemap-0.xml", "utf8");
  assert.deepEqual(
    indice.map((e) => e.html).sort(),
    paginas
      .filter((p) => p.html.includes('class="pieza"'))
      .map((p) => url(p.ruta))
      .sort(),
  );
  for (const { ruta, html } of paginas) {
    const e = indice.find((e) => e.html === url(ruta));
    const alterno =
      /<link rel="alternate" type="text\/markdown" href="([^"]+)"/.exec(
        html,
      )?.[1];
    assert.equal(alterno, e?.markdown);
    const articulo = esquemaJsonLd.parse(leerJsonLd(html)[0])["@graph"][1];
    if (articulo && !articulo.dateModified)
      assert.ok(mapa.includes(`<loc>${url(ruta)}</loc></url>`));
    if (!e) continue;
    assert.equal(e.fechaRevision, articulo?.dateModified ?? null);
    assert.equal(e.titulo, meta(html, "og:title"));
    assert.equal(e.descripcion, meta(html, "description"));
    const archivo = "/agentes" + ruta + "index.md";
    assert.equal(e.markdown, url(archivo));
    const md = await readFile("dist" + archivo, "utf8");
    assert.ok(md.startsWith(e.html + "\n\n# " + e.cita + "\n"));
    assert.doesNotMatch(md, /\[\[(he|tr|ref):|<nav|<script|<article/);
    for (const [, titulo] of html.matchAll(
      /<section id="[^"]+">\s*<h2>(.*?)<\/h2>/gs,
    ))
      assert.ok(md.includes("## " + textoPlano(titulo)), titulo);
    compararEstructura(html, md, ruta);
    for (const fuente of articulo?.citation ?? []) {
      assert.ok(md.includes(fuente.name), fuente.name);
      if (fuente.url) assert.ok(md.includes(fuente.url), fuente.url);
    }
    if (e.osis === "Gen.1.6") {
      assert.match(html, /<section id="cuadro"/);
      assert.match(html, /<ul class="versiones"/);
      assert.match(md, /\n#### 2\. Las nubes\n/);
      assert.match(
        md,
        /Y dijo Dios: Haya expansión en medio de las aguas, y separe las aguas de las aguas\./,
      );
      assert.match(md, /רָקִיעַ · rāqîaʿ · expansión/);
      assert.match(md, /John Skinner, y Keil y Delitzsch/);
      assert.match(md, /\[1, s\. v\. רָקִיעַ, p\. 956\]/);
      assert.match(
        md,
        /\[1\] Francis Brown.*https:\/\/www.sefaria.org\/BDB.*p\. 956/,
      );
    }
  }
});
