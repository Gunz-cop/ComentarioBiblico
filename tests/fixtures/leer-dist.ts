import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export interface PaginaDist {
  archivo: string;
  /** Ruta pública, con barra final. */
  ruta: string;
  html: string;
}

/** Todas las páginas compiladas menos la 404, que no tiene dirección propia. */
export async function leerPaginas(dir: string): Promise<PaginaDist[]> {
  const archivos = (await readdir(dir, { recursive: true }))
    .map((a) => a.replaceAll("\\", "/"))
    .filter((a) => a.endsWith("index.html"))
    .sort();
  return Promise.all(
    archivos.map(async (archivo) => ({
      archivo,
      ruta: "/" + archivo.replace(/index\.html$/, ""),
      html: await readFile(join(dir, archivo), "utf8"),
    })),
  );
}

export async function leerMapa(dir: string) {
  const mapa = await readFile(join(dir, "sitemap-0.xml"), "utf8");
  return [...mapa.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url).sort();
}

const entidades: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};
export function decodificar(texto: string) {
  return texto.replace(
    /&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi,
    (todo, decimal, hexadecimal, nombre) =>
      decimal
        ? String.fromCodePoint(Number(decimal))
        : hexadecimal
          ? String.fromCodePoint(parseInt(hexadecimal, 16))
          : (entidades[nombre.toLowerCase()] ?? todo),
  );
}

/** Lo que lee un agente sin ejecutar scripts: el texto, sin marcado. */
export function textoPlano(html: string) {
  return decodificar(
    html
      .replace(/<(script|style|svg)\b.*?<\/\1>/gs, "")
      .replace(/<[^>]*>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();
}

export function meta(html: string, nombre: string) {
  const etiquetas = [...html.matchAll(/<meta\s([^>]*)>/g)].map(([, a]) => a);
  const valores = etiquetas
    .filter((a) => new RegExp(`(?:name|property)="${nombre}"`).test(a))
    .map((a) => decodificar(/content="([^"]*)"/.exec(a)?.[1] ?? ""));
  return valores.length === 1 ? valores[0] : undefined;
}

export function canonica(html: string) {
  return /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
}

export function leerJsonLd(html: string): unknown[] {
  return [
    ...html.matchAll(
      /<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs,
    ),
  ].map(([, json]) => JSON.parse(json) as unknown);
}
