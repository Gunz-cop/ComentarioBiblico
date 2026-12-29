import type { APIRoute } from "astro";
import { rutas } from "../../../dominio/paginas.ts";
import { comentarios, markdown } from "../../../seo/lectura.ts";

export function getStaticPaths() {
  return comentarios.map((osis) => ({
    params: { ruta: rutas.get(osis)!.slice(1, -1) },
    props: { osis },
  }));
}

export const GET: APIRoute<{ osis: string }> = ({ props, site, url }) =>
  new Response(markdown(props.osis, site ?? url), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
