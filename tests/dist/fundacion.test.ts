import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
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
) {
  const directorio = await mkdtemp(".dist-verificacion-");

  try {
    const npm = process.env.npm_execpath;
    assert.ok(npm, "Ejecuta esta prueba con npm run test:dist.");
    execFileSync(
      process.execPath,
      [npm, "run", "build", "--", "--outDir", directorio],
      {
        env: { ...process.env, SITIO_MODO: modo, SITIO_URL: sitioUrl },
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
    assert.match(html, /href="https:\/\/example\.invalid\/"/);

    for (const sitemap of ["sitemap-0.xml", "sitemap-index.xml"]) {
      await assert.rejects(readFile(join(directorio, sitemap)), {
        code: "ENOENT",
      });
    }
  });
});
