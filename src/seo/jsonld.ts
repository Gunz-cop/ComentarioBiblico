import { esquemaJsonLd, type JsonLd } from "../contratos/jsonld.ts";
import type { Ficha } from "../contratos/ficha.ts";
import type { Fuente } from "../contratos/fuentes.ts";
import type { Edicion } from "../contratos/texto.ts";

export interface PaginaSeo {
  ficha: Pick<Ficha, "titulo" | "descripcion">;
  /** De Inicio a la propia página, solo con destinos visibles. */
  migas: { nombre: string; ruta: string }[];
  /** Solo en libro, capítulo y versículo. */
  articulo?: {
    edicion: Pick<Edicion, "nombre" | "procedencia">;
    fuentes: Pick<Fuente, "autor" | "titulo" | "url">[];
    /** Revisiones de las piezas que se ven en la página. */
    fechas: (string | null | undefined)[];
  };
}

export function construirJsonLd(
  site: URL,
  { ficha, migas, articulo }: PaginaSeo,
): JsonLd {
  const pasos = migas.map(({ nombre, ruta }, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: nombre,
    item: new URL(ruta, site).href,
  }));
  const grafo: unknown[] = [
    { "@type": "BreadcrumbList", itemListElement: pasos },
  ];
  if (articulo) {
    const { edicion, fuentes, fechas } = articulo;
    // Las fechas editoriales son AAAA-MM-DD y se ordenan como texto.
    const revision = fechas
      .filter((f) => typeof f === "string")
      .sort()
      .at(-1);
    grafo.push({
      "@type": "Article",
      headline: ficha.titulo,
      description: ficha.descripcion,
      url: pasos.at(-1)?.item,
      inLanguage: "es",
      ...(revision && { dateModified: revision }),
      isBasedOn: {
        "@type": "CreativeWork",
        name: edicion.nombre,
        url: edicion.procedencia.url,
      },
      ...(fuentes.length && {
        citation: fuentes.map(({ autor, titulo, url }) => ({
          "@type": "CreativeWork",
          name: titulo,
          creditText: autor,
          ...(url && { url }),
        })),
      }),
    });
  }
  return esquemaJsonLd.parse({
    "@context": "https://schema.org",
    "@graph": grafo,
  });
}

// Un «<» dentro de un dato no puede cerrar el elemento script.
export function serializarJsonLd(dato: JsonLd) {
  return JSON.stringify(dato).replace(/</g, "\\u003c");
}
