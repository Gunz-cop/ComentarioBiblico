import { describe, expect, it } from "vitest";
import { resolverModo } from "../../scripts/verificar/modo.ts";

describe("modos de compilación", () => {
  it("usa producción por defecto y conserva la URL configurada", () => {
    expect(resolverModo(undefined, "https://comentario.example/")).toEqual({
      modo: "produccion",
      site: "https://comentario.example/",
      sitemap: true,
    });
  });

  it("deja la URL sin definir si falta, para que el build pueda rechazarla", () => {
    expect(resolverModo().site).toBeUndefined();
  });

  it.each([
    ["preview", false],
    ["test", true],
  ])(
    "en %s usa el dominio reservado y aplica su política de sitemap",
    (modo, sitemap) => {
      expect(resolverModo(modo, "https://comentario.example/")).toEqual({
        modo,
        site: "https://example.invalid",
        sitemap,
      });
    },
  );

  it("rechaza modos desconocidos y URLs de producción no válidas", () => {
    expect(() => resolverModo("producción")).toThrow("SITIO_MODO inválido");
    expect(() => resolverModo("produccion", "/local")).toThrow("SITIO_URL");
    expect(() => resolverModo("produccion", "file:///local")).toThrow(
      "SITIO_URL",
    );
  });
});
