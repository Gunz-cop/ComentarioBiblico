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
}
