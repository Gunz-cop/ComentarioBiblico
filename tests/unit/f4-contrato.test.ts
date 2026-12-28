import { describe, expect, it } from "vitest";
import { esquemaJsonLd } from "../../src/contratos/jsonld.ts";

const pagina = "https://example.invalid/antiguo-testamento/genesis/";
const paso = (position: number, item: string) => ({
  "@type": "ListItem",
  position,
  name: "Nombre " + position,
  item,
});
const migas = {
  "@type": "BreadcrumbList",
  itemListElement: [paso(1, "https://example.invalid/"), paso(2, pagina)],
};
const obra = {
  "@type": "CreativeWork",
  name: "Obra de prueba",
  creditText: "Autor ficticio",
  url: "https://example.invalid/obra",
};
const articulo = {
  "@type": "Article",
  headline: "Título",
  description: "Descripción",
  url: pagina,
  inLanguage: "es",
  dateModified: "2026-12-27",
  isBasedOn: obra,
  citation: [obra],
};
const valido = (...grafo: unknown[]) =>
  esquemaJsonLd.safeParse({
    "@context": "https://schema.org",
    "@graph": grafo,
  }).success;

describe("CT-12, datos estructurados", () => {
  it("admite migas solas y migas con artículo", () => {
    expect(valido(migas)).toBe(true);
    expect(valido(migas, articulo)).toBe(true);
  });

  it("admite un artículo sin fecha de revisión ni fuentes", () => {
    const { dateModified, citation, ...borrador } = articulo;
    expect([dateModified, citation]).toHaveLength(2);
    expect(valido(migas, borrador)).toBe(true);
  });

  it.each([
    ["una lista vacía", []],
    ["una numeración con saltos", [paso(1, pagina), paso(3, pagina + "a/")]],
    ["una numeración que empieza en cero", [paso(0, pagina)]],
    ["una página repetida", [paso(1, pagina), paso(2, pagina)]],
    ["una dirección relativa", [paso(1, "/antiguo-testamento/")]],
  ])("rechaza migas con %s", (_, itemListElement) => {
    expect(valido({ ...migas, itemListElement })).toBe(false);
  });

  it.each([
    ["otro idioma", { inLanguage: "en" }],
    ["una fecha con hora", { dateModified: "2026-12-27T00:00:00Z" }],
    ["una fecha nula", { dateModified: null }],
    ["una lista de fuentes vacía", { citation: [] }],
    ["un campo fuera del contrato", { author: "Nombre" }],
    ["la dirección de otra página", { url: pagina + "otra/" }],
  ])("rechaza un artículo con %s", (_, cambio) => {
    expect(valido(migas, { ...articulo, ...cambio })).toBe(false);
  });

  it("exige migas y rechaza el marcado FAQPage", () => {
    expect(valido(articulo)).toBe(false);
    expect(valido({ "@type": "FAQPage", mainEntity: [] })).toBe(false);
    expect(valido(migas, { "@type": "FAQPage", mainEntity: [] })).toBe(false);
  });
});
