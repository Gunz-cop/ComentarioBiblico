import type { APIRoute } from "astro";
import { construirRobots } from "../seo/agentes.ts";
import { hayMapa } from "../seo/indice.ts";

export const GET: APIRoute = ({ site, url }) =>
  new Response(construirRobots(site ?? url, hayMapa));
