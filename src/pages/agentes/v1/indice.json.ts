import type { APIRoute } from "astro";
import { comentarios, entrada } from "../../../seo/lectura.ts";

export const GET: APIRoute = ({ site, url }) =>
  comentarios.length
    ? Response.json(comentarios.map((osis) => entrada(osis, site ?? url)))
    : new Response(null);
