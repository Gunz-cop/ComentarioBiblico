import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { esquemaPortada } from "../../src/contratos/portada.ts";

test("P-CA1: el sitio es estático y no incorpora dependencias del contador", () => {
  const worker = readFileSync("wrangler.jsonc", "utf8");
  expect(worker).not.toMatch(/"(main|run_worker_first)"\s*:/);
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  expect(Object.keys(pkg.dependencies)).toEqual([
    "@astrojs/sitemap",
    "astro",
    "yaml",
  ]);
  expect(Object.keys(pkg.devDependencies)).toHaveLength(13);
});
test("Privacidad requiere comprobar el buzón para publicar", () => {
  const pagina = JSON.parse(
    readFileSync("content/portadas/privacidad.json", "utf8"),
  );
  expect(
    esquemaPortada.safeParse({
      ...pagina,
      estado: "publicado",
      buzonComprobado: false,
    }).success,
  ).toBe(false);
  expect(
    esquemaPortada.safeParse({
      ...pagina,
      estado: "publicado",
      buzonComprobado: true,
    }).success,
  ).toBe(true);
});
