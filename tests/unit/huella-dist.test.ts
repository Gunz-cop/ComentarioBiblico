import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { calcularHuellaDist } from "../../scripts/verificar/huella-dist.ts";

let directorio: string;

beforeEach(async () => {
  directorio = await mkdtemp(".dist-verificacion-");
  await mkdir(join(directorio, "assets"));
});

afterEach(async () => {
  await rm(directorio, { recursive: true, force: true });
});

describe("huellaDist", () => {
  it("ignora el manifiesto raíz y conserva la huella al cambiar el orden de escritura", async () => {
    const html = join(directorio, "index.html");
    const asset = join(directorio, "assets", "inicio.css");
    await writeFile(html, "<h1>Portada</h1>");
    await writeFile(asset, "body {}");
    const huella = await calcularHuellaDist(directorio);

    await rm(html);
    await rm(asset);
    await writeFile(asset, "body {}");
    await writeFile(html, "<h1>Portada</h1>");
    await writeFile(join(directorio, "build.json"), '{"commit":"otro"}');

    expect(huella).toMatch(/^[\da-f]{64}$/);
    expect(await calcularHuellaDist(directorio)).toBe(huella);
  });

  it("cambia al modificar archivos anidados, sus rutas o sus bytes", async () => {
    const archivo = join(directorio, "assets", "build.json");
    const inicial = await calcularHuellaDist(directorio);
    await writeFile(archivo, Buffer.from([0x00, 0xff]));
    const conArchivo = await calcularHuellaDist(directorio);
    expect(conArchivo).not.toBe(inicial);

    await writeFile(archivo, Buffer.from([0x00, 0xfe]));
    const modificado = await calcularHuellaDist(directorio);
    expect(modificado).not.toBe(conArchivo);

    await rename(archivo, join(directorio, "assets", "renombrado.json"));
    expect(await calcularHuellaDist(directorio)).not.toBe(modificado);
  });
});
