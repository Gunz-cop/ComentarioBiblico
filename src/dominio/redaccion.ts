import { anotar } from "./notas.ts";
import { datos, modo } from "./paginas.ts";
import { esPublicable } from "./publicacion.ts";

/** Texto editorial visible de una portada, un libro o un capítulo. */
export function redaccionVisible(pagina: string) {
  const pieza = datos.redaccion.get(pagina);
  const visible = pieza && esPublicable(pieza, modo) ? pieza : undefined;
  const grupo = !visible
    ? []
    : "afirmaciones" in visible
      ? visible.afirmaciones
      : Object.values(visible.secciones).flatMap((g) =>
          g.flatMap((a) => ("afirmaciones" in a ? a.afirmaciones : [a])),
        );
  return { pieza: visible, grupo, notas: anotar(grupo) };
}
