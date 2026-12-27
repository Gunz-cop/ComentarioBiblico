import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export async function calcularHuellaDist(directorio: string): Promise<string> {
  const huella = createHash("sha256");

  async function agregarArbol(rutaRelativa: string): Promise<void> {
    const entradas = await readdir(join(directorio, rutaRelativa), {
      withFileTypes: true,
    });
    entradas.sort((a, b) => (a.name < b.name ? -1 : Number(a.name > b.name)));

    for (const entrada of entradas) {
      const ruta = rutaRelativa + entrada.name;
      if (ruta === "build.json") continue;

      if (entrada.isDirectory()) {
        await agregarArbol(ruta + "/");
      } else if (entrada.isFile()) {
        const bytes = await readFile(join(directorio, ruta));
        const hash = createHash("sha256").update(bytes).digest("hex");
        huella.update(JSON.stringify([ruta, hash]) + "\n");
      } else {
        throw new Error(`Tipo de archivo no admitido en dist: ${ruta}`);
      }
    }
  }

  await agregarArbol("");
  return huella.digest("hex");
}
