import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { calcularHuellaDist } from "./scripts/verificar/huella-dist.ts";
import {
  mostrarHallazgo,
  validarRepositorio,
} from "./src/validacion/archivos.ts";
import { resolverModo } from "./scripts/verificar/modo.ts";

const {
  modo,
  site,
  sitemap: generarSitemap,
} = resolverModo(process.env.SITIO_MODO, process.env.SITIO_URL);

export default defineConfig({
  output: "static",
  trailingSlash: "always",
  site,
  build: { inlineStylesheets: "never" },
  vite: { define: { "import.meta.env.SITIO_MODO": JSON.stringify(modo) } },
  integrations: [
    ...(generarSitemap ? [sitemap()] : []),
    {
      name: "validar-datos",
      hooks: {
        "astro:build:start": () => {
          const hallazgos = validarRepositorio(
            fileURLToPath(new URL(".", import.meta.url)),
            { exigirCorteF2b: true },
          );
          if (hallazgos.length)
            throw new Error(hallazgos.map(mostrarHallazgo).join("\n"));
        },
      },
    },
    {
      name: "manifiesto-dist",
      hooks: {
        "astro:config:setup": ({ command }) => {
          if (command === "build" && !site) {
            throw new Error(
              "Define SITIO_URL con una URL absoluta para compilar en modo produccion.",
            );
          }
        },
        "astro:build:done": async ({ dir }) => {
          const commit = execFileSync("git", ["rev-parse", "HEAD"], {
            encoding: "utf8",
          }).trim();
          const huellaDist = await calcularHuellaDist(fileURLToPath(dir));
          const manifiesto = { commit, modo, versionEsquema: 1, huellaDist };

          await writeFile(
            new URL("build.json", dir),
            JSON.stringify(manifiesto, null, 2) + "\n",
          );
        },
      },
    },
  ],
});
