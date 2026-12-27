export const URL_DE_PRUEBA = "https://example.invalid";

export function resolverModo(modo = "produccion", sitioUrl?: string) {
  switch (modo) {
    case "produccion": {
      const url = sitioUrl ? URL.parse(sitioUrl) : null;
      if (sitioUrl && (!url || !["https:", "http:"].includes(url.protocol))) {
        throw new Error("SITIO_URL debe ser una URL absoluta HTTP o HTTPS.");
      }
      return { modo, site: url?.href, sitemap: true };
    }
    case "preview":
      return { modo, site: URL_DE_PRUEBA, sitemap: false };
    case "test":
      return { modo, site: URL_DE_PRUEBA, sitemap: true };
    default:
      throw new Error(
        `SITIO_MODO inválido: ${modo}. Usa produccion, preview o test.`,
      );
  }
}
