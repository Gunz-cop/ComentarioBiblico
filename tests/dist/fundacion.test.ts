import { gzipSync } from "node:zlib";
import { fuente, revisada } from "../fixtures/f1a/datos.ts";
import { esquemaFicha } from "../../src/contratos/ficha.ts";
import { esquemaPortada } from "../../src/contratos/portada.ts";
import { leerArchivo } from "../../src/validacion/archivos.ts";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cp,
  mkdir,
  writeFile,
  readdir,
  mkdtemp,
  readFile,
  rm,
} from "node:fs/promises";
import { resolve, join } from "node:path";
import { test } from "node:test";
import { calcularHuellaDist } from "../../scripts/verificar/huella-dist.ts";
import { URL_CANONICA } from "../../src/dominio/identidad.ts";
import { URL_DE_PRUEBA } from "../../scripts/verificar/modo.ts";

const modoBuild = process.env.SITIO_MODO === "test" ? "test" : "produccion";
const sitioUrl = modoBuild === "test" ? URL_DE_PRUEBA : URL_CANONICA;

async function leerManifiesto(directorio: string) {
  const json = await readFile(join(directorio, "build.json"), "utf8");
  return JSON.parse(json);
}

async function construir(
  modo: "produccion" | "test" | "preview",
  verificar: (directorio: string) => Promise<void>,
  cwd = ".",
) {
  const directorio = await mkdtemp(".dist-verificacion-");

  try {
    const npm = process.env.npm_execpath;
    assert.ok(npm, "Ejecuta esta prueba con npm run test:dist.");
    execFileSync(
      process.execPath,
      [npm, "run", "build", "--", "--outDir", resolve(directorio)],
      {
        cwd,
        env: {
          ...process.env,
          SITIO_MODO: modo,
          SITIO_URL: modo === "produccion" ? URL_CANONICA : URL_DE_PRUEBA,
        },
        stdio: "inherit",
      },
    );
    await verificar(directorio);
  } finally {
    await rm(directorio, { recursive: true, force: true });
  }
}

test("el artefacto tiene portada indexable, sitemap y manifiesto válido", async () => {
  const html = await readFile("dist/index.html", "utf8");
  assert.doesNotMatch(html, /\bnoindex\b/i);

  const sitemap = await readFile("dist/sitemap-0.xml", "utf8");
  const portada = new URL("/", sitioUrl).href;
  assert.ok(html.includes(`rel="canonical" href="${portada}"`));
  assert.ok(sitemap.includes(`<loc>${portada}</loc>`));

  const manifiesto = await leerManifiesto("dist");
  const commit = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  assert.deepEqual(manifiesto, {
    commit,
    modo: modoBuild,
    versionEsquema: 1,
    huellaDist: await calcularHuellaDist("dist"),
  });
});

test("dos builds del mismo modo dan la misma huellaDist", async () => {
  const primero = await leerManifiesto("dist");
  await construir(modoBuild, async (directorio) => {
    const segundo = await leerManifiesto(directorio);
    assert.equal(segundo.huellaDist, primero.huellaDist);
    console.log(`huellaDist reproducida: ${primero.huellaDist}`);
  });
});

test("preview marca la portada como no indexable y omite el sitemap", async () => {
  await construir("preview", async (directorio) => {
    const html = await readFile(join(directorio, "index.html"), "utf8");
    assert.match(html, /<meta name="robots" content="noindex"\s*\/?>/);
    assert.match(html, /No publicado/);
    assert.match(html, /Texto pendiente/);
    assert.match(html, /href="https:\/\/example\.invalid\/"/);

    for (const sitemap of ["sitemap-0.xml", "sitemap-index.xml"]) {
      await assert.rejects(readFile(join(directorio, sitemap)), {
        code: "ENOENT",
      });
    }
  });
});

test("producción real solo contiene la 404, sin URLs del silo", async () => {
  await construir("produccion", async (dir) => {
    const archivos = await readdir(dir, { recursive: true });
    assert.deepEqual(
      archivos.filter((a) => a.endsWith(".html")),
      ["404.html"],
    );
    for (const archivo of archivos.filter((a) => /\.(html|xml)$/.test(a))) {
      const texto = await readFile(join(dir, archivo), "utf8");
      assert.doesNotMatch(
        texto,
        /noindex|<url>|Génesis|Texto pendiente|Borrador|No publicado/i,
      );
    }
  });
});

test("producción aislada publica solo fichas y textos revisados y publicados", async () => {
  const raiz = await mkdtemp(".dist-verificacion-");
  try {
    for (const ruta of [
      "src",
      "scripts",
      "data",
      "content",
      "public",
      "package.json",
      "astro.config.ts",
      "tsconfig.json",
    ])
      await cp(ruta, join(raiz, ruta), { recursive: true });
    const guardar = async (ruta: string, dato: unknown) =>
      writeFile(join(raiz, ruta + ".json"), JSON.stringify(dato));
    for (const pagina of ["inicio", "antiguo", "Gen.1"]) {
      const ruta = "content/fichas/" + pagina;
      await guardar(
        ruta,
        revisada(esquemaFicha.parse(leerArchivo(ruta + ".json")), "publicado"),
      );
    }
    await guardar("data/fuentes/fixture", fuente);
    await mkdir(join(raiz, "content/portadas"), { recursive: true });
    const portada = esquemaPortada.parse({
      pagina: "inicio",
      texto: "CENTINELA-PUBLICADO",
      fuentes: [fuente.id],
      estado: "borrador",
      revisadoPor: null,
      fechaRevision: null,
      huellaRevisada: null,
    });
    await guardar("content/portadas/inicio", revisada(portada, "publicado"));
    await guardar(
      "content/portadas/antiguo",
      revisada({ ...portada, pagina: "antiguo", texto: "CENTINELA-APROBADO" }),
    );
    await mkdir(join(raiz, "content/comentarios"), { recursive: true });
    await guardar("content/comentarios/Gen.1", {
      tipo: "capitulo",
      ancla: "Gen.1",
      asistidoPorIA: false,
      versionEsquema: 1,
      estado: "borrador",
      revisadoPor: null,
      fechaRevision: null,
      huellaRevisada: null,
      fuentes: [fuente.id],
      secciones: {
        explicacion: [
          {
            texto: "CENTINELA-BORRADOR",
            tipo: "historica",
            fuentes: [{ id: fuente.id }],
          },
        ],
      },
    });
    await construir(
      "produccion",
      async (dir) => {
        const archivos = await readdir(dir, { recursive: true });
        const paginas = archivos.filter((a) => a.endsWith(".html"));
        assert.equal(paginas.length, 4);
        const inicio = await readFile(join(dir, "index.html"), "utf8");
        assert.match(inicio, /CENTINELA-PUBLICADO/);
        assert.ok(inicio.includes(fuente.titulo));
        const mapa = await readFile(join(dir, "sitemap-0.xml"), "utf8");
        assert.equal(mapa.match(/<loc>/g)?.length, 3);
        for (const archivo of paginas) {
          const html = await readFile(join(dir, archivo), "utf8");
          assert.doesNotMatch(
            html,
            /CENTINELA-(APROBADO|BORRADOR)|class="abrir"|noindex|Texto pendiente/,
          );
          if (archivo !== "404.html")
            assert.ok(
              mapa.includes(
                "<loc>" +
                  URL_CANONICA +
                  "/" +
                  archivo.replace(/index\.html$/, "") +
                  "</loc>",
              ),
            );
        }
      },
      raiz,
    );
  } finally {
    await rm(raiz, { recursive: true, force: true });
  }
});

test("presupuesto de Génesis 1, HTML y CSS con paisaje y tema incluidos", async () => {
  if (modoBuild !== "test") return;
  const archivos = await readdir("dist", { recursive: true });
  const htmls = await Promise.all(
    archivos
      .filter((a) => a.endsWith(".html"))
      .map((a) => readFile(join("dist", a), "utf8")),
  );
  const html = htmls.find((h) => h.includes('data-osis="Gen.1.1"'))!;
  const scripts = [...html.matchAll(/<script>(.*?)<\/script>/gs)];
  assert.equal(scripts.length, 1);
  assert.ok(Buffer.byteLength(scripts[0][1]) < 1024);
  const css = await readFile(
    join("dist", html.match(/rel="stylesheet" href="([^"]+)"/)![1]),
  );
  const articulos = html.match(/<article .*?<\/article>/gs)!;
  const muestra = articulos.slice(0, 5).join("");
  const base = html.replace(
    /<div class="acciones">.*?<\/section>\s*<\/div>/gs,
    "",
  );
  assert.ok(!base.includes("<section popover"));
  const peso = (texto: string) => gzipSync(texto).length;
  const total = peso(html) + peso(css.toString());
  const sinFichas = peso(base) + peso(css.toString());
  const estimacion = sinFichas + ((total - sinFichas) * articulos.length) / 5;
  console.log({
    bytesSinComprimir: Buffer.byteLength(html) + css.length,
    gzip: total,
    bloque1a5: peso(muestra),
    estimacion31: Math.round(estimacion),
  });
  assert.ok(total < 200000);
});
