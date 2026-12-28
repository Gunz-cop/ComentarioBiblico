import { URL_CANONICA } from "../../src/dominio/identidad.ts";

export const URL_DE_PRUEBA = "https://example.invalid";

export function resolverModo(modo = "produccion", sitioUrl?: string) {
  switch (modo) {
    case "produccion": {
      if (
        sitioUrl &&
        sitioUrl !== URL_CANONICA &&
        sitioUrl !== URL_CANONICA + "/"
      ) {
        throw new Error(`En producción SITIO_URL debe ser ${URL_CANONICA}.`);
      }
      return { modo, site: sitioUrl ? URL_CANONICA : undefined, sitemap: true };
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
