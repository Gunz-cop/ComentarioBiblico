import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { URL_CANONICA } from "../../src/dominio/identidad.ts";
import { calcularHuellaDist } from "./huella-dist.ts";

assert.ok((await stat("dist/index.html")).isFile(), "Falta Inicio");
const esperado = JSON.parse(await readFile("dist/build.json", "utf8"));
assert.equal(esperado.modo, "produccion");
assert.ok(process.env.GITHUB_SHA, "Falta GITHUB_SHA");
assert.equal(esperado.commit, process.env.GITHUB_SHA);
assert.equal(esperado.versionEsquema, 1);
assert.equal(esperado.huellaDist, await calcularHuellaDist("dist"));

if (process.argv.includes("--confirmar")) {
  const respuesta = await fetch(URL_CANONICA + "/build.json", {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(respuesta.status, 200);
  assert.deepEqual(await respuesta.json(), esperado);
}
