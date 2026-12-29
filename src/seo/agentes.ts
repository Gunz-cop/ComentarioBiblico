import { LICENCIA_PROPIA, NOMBRE_SITIO } from "../dominio/identidad.ts";

const MAPA = "/sitemap-index.xml";

/** Sin páginas publicadas no hay mapa del sitio que anunciar. */
export function construirRobots(site: URL, hayMapa: boolean) {
  const lineas = [
    "User-agent: *",
    "Allow: /",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
  ];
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
  ejemplo?: Entrada;
  metodologia?: Entrada;
  libros: (Entrada & { capitulos: Entrada[] })[];
  otras: Entrada[];
  licencias: string[];
}

export function construirLlms(
  site: URL,
  { proposito, ejemplo, metodologia, libros, otras, licencias }: Indice,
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
      ...bloque(
        "Buscar y citar un versículo",
        ejemplo
          ? [
              punto({
                nombre: "Índice de artículos",
                ruta: "/agentes/v1/indice.json",
                descripcion:
                  "Busca la cita exacta en `cita` o su identificador OSIS en `versiculos` (Génesis 1:13 → Gen.1.13). Si hay dos coincidencias, prefiere el artículo individual al rango.",
              }),
              punto(ejemplo),
              "- Abre la URL `markdown` para leer el texto y sus notas. Cita la URL canónica `html` de la primera línea, la edición y las fuentes con su localizador.",
            ]
          : [],
      ),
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
