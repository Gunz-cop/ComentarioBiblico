import type { Revision } from "../../src/dominio/huella.ts";
import { globSync, writeFileSync } from "node:fs";
import { leerArchivo } from "../../src/validacion/archivos.ts";
import { cp } from "node:fs/promises";
import { join } from "node:path";

export async function copiarSitio(raiz: string) {
  for (const ruta of [
    ".agents/skills/references/presentaciones.md",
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
  restablecerBorradores(raiz);
}

export const borrador: Revision = {
  estado: "borrador",
  revisadoPor: null,
  fechaRevision: null,
  huellaRevisada: null,
};

// Solo para árboles temporales, incluidos los recortes de las pruebas unitarias.
export function restablecerBorradores(raiz: string) {
  for (const ruta of globSync(
    "{content,data/lexico,data/fuentes}/**/*.{json,yaml,yml}",
    { cwd: raiz },
  )) {
    const archivo = join(raiz, ruta);
    const pieza = leerArchivo(archivo) as Record<string, unknown>;
    const campos =
      "verificadaPor" in pieza
        ? { verificadaPor: null, fechaVerificacion: null }
        : borrador;
    if (Object.entries(campos).some(([k, v]) => pieza[k] !== v))
      writeFileSync(archivo, JSON.stringify({ ...pieza, ...campos }));
  }
}
