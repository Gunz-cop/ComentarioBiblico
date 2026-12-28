import { LICENCIA_PROPIA, NOMBRE_SITIO } from "../dominio/identidad.ts";

const MAPA = "/sitemap-index.xml";

/** Sin páginas publicadas no hay mapa del sitio que anunciar. */
export function construirRobots(site: URL, hayMapa: boolean) {
  const lineas = ["User-agent: *", "Allow: /"];
  if (hayMapa) lineas.push("", "Sitemap: " + new URL(MAPA, site).href);
  return lineas.join("\n") + "\n";
}

export interface Entrada {
  nombre: string;
  /** Sin ruta, el nivel no está publicado y va como texto. */
  ruta?: string;
  descripcion?: string;
}

export interface Indice {
  proposito: string;
  metodologia?: Entrada;
  libros: (Entrada & { capitulos: Entrada[] })[];
  otras: Entrada[];
  licencias: string[];
}

export function construirLlms(
  site: URL,
  { proposito, metodologia, libros, otras, licencias }: Indice,
) {
  const punto = ({ nombre, ruta, descripcion }: Entrada, sangria = "") =>
    sangria +
    "- " +
    (ruta ? `[${nombre}](${new URL(ruta, site).href})` : nombre) +
    (descripcion ? ": " + descripcion : "");
  const bloque = (titulo: string, lineas: string[]) =>
    lineas.length ? ["", "## " + titulo, "", ...lineas] : [];
  return (
    [
      "# " + NOMBRE_SITIO,
      "",
      "> " + proposito,
      ...bloque("Metodología", metodologia ? [punto(metodologia)] : []),
      ...bloque(
        "Libros y capítulos",
        libros.flatMap((libro) => [
          punto(libro),
          ...libro.capitulos.map((c) => punto(c, "  ")),
        ]),
      ),
      ...bloque("Más páginas", [
        ...otras.map((o) => punto(o)),
        punto({
          nombre: "Mapa del sitio",
          ruta: MAPA,
          descripcion:
            "todas las páginas publicadas, también los comentarios por versículo.",
        }),
      ]),
      ...bloque(
        "Licencias",
        [...licencias, LICENCIA_PROPIA].map((l) => "- " + l),
      ),
    ].join("\n") + "\n"
  );
}
