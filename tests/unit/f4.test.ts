import { describe, expect, it } from "vitest";
import { construirLlms, construirRobots } from "../../src/seo/agentes.ts";
import {
  construirJsonLd,
  serializarJsonLd,
  type PaginaSeo,
} from "../../src/seo/jsonld.ts";
import { fuente } from "../fixtures/f1a/datos.ts";

const site = new URL("https://example.invalid");
const pagina: PaginaSeo = {
  ficha: { titulo: "Título", descripcion: "Descripción" },
  migas: [
    { nombre: "Inicio", ruta: "/" },
    { nombre: "Génesis", ruta: "/antiguo-testamento/genesis/" },
  ],
};
const articulo: PaginaSeo["articulo"] = {
  edicion: {
    nombre: "Edición de prueba",
    procedencia: {
      nombre: "Edición de prueba",
      version: "1",
      url: "https://example.invalid/edicion/",
      licencia: "Dominio público",
      fechaObtencion: "2026-12-27",
      atribucion: "Edición de prueba. Dominio público.",
    },
  },
  fuentes: [fuente],
  fechaRevision: "2027-01-03",
};

describe("CT-12, construcción del JSON-LD", () => {
  it("numera las migas con direcciones completas", () => {
    const [migas, resto] = construirJsonLd(site, pagina)["@graph"];
    expect(resto).toBeUndefined();
    expect(migas.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Inicio",
        item: "https://example.invalid/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Génesis",
        item: "https://example.invalid/antiguo-testamento/genesis/",
      },
    ]);
  });

  it("describe el artículo con la revisión más reciente, la edición y sus fuentes", () => {
    const dato = construirJsonLd(site, { ...pagina, articulo });
    expect(dato["@graph"][1]).toEqual({
      "@type": "Article",
      headline: "Título",
      description: "Descripción",
      url: "https://example.invalid/antiguo-testamento/genesis/",
      inLanguage: "es",
      dateModified: "2027-01-03",
      isBasedOn: {
        "@type": "CreativeWork",
        name: "Edición de prueba",
        url: "https://example.invalid/edicion/",
      },
      citation: [
        {
          "@type": "CreativeWork",
          name: fuente.titulo,
          creditText: fuente.autor,
        },
      ],
    });
  });

  it("omite la fecha y las fuentes que no existen", () => {
    const texto = serializarJsonLd(
      construirJsonLd(site, {
        ...pagina,
        articulo: { ...articulo, fuentes: [], fechaRevision: undefined },
      }),
    );
    expect(texto).not.toMatch(/dateModified|citation|null/);
  });

  it("no expone quién verificó una fuente ni deja cerrar el script", () => {
    const texto = serializarJsonLd(
      construirJsonLd(site, {
        ...pagina,
        ficha: { titulo: "</script><b>", descripcion: "Descripción" },
        articulo,
      }),
    );
    expect(texto).not.toContain("<");
    expect(texto).not.toContain("Revisor ficticio");
    expect(JSON.parse(texto)["@graph"][1].headline).toBe("</script><b>");
  });
});

describe("robots.txt", () => {
  it("anuncia el mapa del sitio solo cuando existe", () => {
    expect(construirRobots(site, false)).toBe(
      "User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n",
    );
    expect(construirRobots(site, true)).toBe(
      "User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n\nSitemap: https://example.invalid/sitemap-index.xml\n",
    );
  });
});

describe("CT-13, llms.txt", () => {
  it("enlaza lo publicado y deja como texto el nivel sin página", () => {
    const texto = construirLlms(site, {
      proposito: "Propósito de prueba.",
      metodologia: {
        nombre: "Metodología",
        ruta: "/metodologia/",
        descripcion: "Resumen.",
      },
      libros: [
        {
          nombre: "Génesis",
          capitulos: [
            { nombre: "Génesis 1", ruta: "/genesis-1/", descripcion: "Uno." },
          ],
        },
      ],
      otras: [],
      licencias: ["Texto en dominio público."],
    });
    expect(texto).toBe(`# Versículo Interlineal

> Propósito de prueba.

## Metodología

- [Metodología](https://example.invalid/metodologia/): Resumen.

## Libros y capítulos

- Génesis
  - [Génesis 1](https://example.invalid/genesis-1/): Uno.

## Más páginas

- [Mapa del sitio](https://example.invalid/sitemap-index.xml): todas las páginas publicadas, también los comentarios por versículo.

## Licencias

- Texto en dominio público.
- Todos los derechos reservados sobre los comentarios y las glosas. Se pueden citar fragmentos con un enlace a la página. La Reina-Valera 1909 es de dominio público y los datos hebreos conservan su licencia CC BY 4.0.
`);
  });

  it("omite las secciones vacías", () => {
    const texto = construirLlms(site, {
      proposito: "Propósito de prueba.",
      libros: [],
      otras: [],
      licencias: [],
    });
    expect(texto).not.toMatch(/## (Metodología|Libros)/);
  });
});
