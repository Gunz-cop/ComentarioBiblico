import { paginas, rutas } from "./src/dominio/paginas.ts";
import { prepararPagina } from "./src/dominio/preparar-pagina.ts";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { execFileSync } from "node:child_process";
import { copyFile, readFile, readdir, writeFile } from "node:fs/promises";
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

const revisiones = new Map<string, string | undefined>();

export default defineConfig({
  output: "static",
  trailingSlash: "always",
  site,
  build: { inlineStylesheets: "never" },
  integrations: [
    ...(generarSitemap
      ? [
          sitemap({
            serialize(item) {
              const fecha = revisiones.get(new URL(item.url).pathname);
              return fecha ? { ...item, lastmod: fecha } : item;
            },
          }),
        ]
      : []),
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
          if (generarSitemap) {
            for (const ficha of paginas)
              revisiones.set(
                rutas.get(ficha.pagina)!,
                prepararPagina(ficha).fechaRevision,
              );
          }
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
          // @astrojs/sitemap añade medianoche UTC a las fechas sin hora.
          // Conservamos la precisión editorial antes de calcular la huella.
          if (generarSitemap) {
            for (const nombre of await readdir(dir)) {
              if (!/^sitemap-(?:index|\d+)\.xml$/.test(nombre)) continue;
              const archivo = new URL(nombre, dir);
              const xml = await readFile(archivo, "utf8");
              const fechas = xml.replaceAll(
                "T00:00:00.000Z</lastmod>",
                "</lastmod>",
              );
              if (fechas !== xml) await writeFile(archivo, fechas);
            }
          }
          if (modo === "preview") {
            // Solo en la copia de salida, antes de sellar el artefacto.
            const archivo = new URL("_headers", dir);
            const reglas = await readFile(archivo, "utf8");
            await writeFile(
              archivo,
              reglas
                .replace(/^  X-Robots-Tag: noindex\r?\n/gm, "")
                .replace(/^\/\*/, "/*\n  X-Robots-Tag: noindex"),
            );
          }
          if (process.env.SITIO_MODO === "produccion")
            await copyFile("src/visita.js", new URL("visita.js", dir));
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
