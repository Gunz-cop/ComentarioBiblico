import type { APIRoute } from "astro";
import { construirLlms } from "../seo/agentes.ts";
import { prepararIndice } from "../seo/indice.ts";

// Una respuesta sin cuerpo no genera archivo en la compilación estática.
export const GET: APIRoute = ({ site, url }) => {
  const indice = prepararIndice();
  return new Response(indice ? construirLlms(site ?? url, indice) : null);
};
