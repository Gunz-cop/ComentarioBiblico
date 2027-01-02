import type { Libro } from "../contratos/canon.ts";
import type { RangoOsis } from "./osis.ts";

export const rutasFijas = {
  inicio: "/",
  antiguo: "/antiguo-testamento/",
  nuevo: "/nuevo-testamento/",
  apocrifos: "/libros-apocrifos/",
  metodologia: "/metodologia/",
  fuentes: "/fuentes/",
  acercaDe: "/acerca-de/",
  privacidad: "/privacidad/",
  noEncontrado: "/404.html",
} as const;

// Solo comprueba la cita. El final completo siempre procede de la ficha.
export function coincideCita(
  final: string,
  libro: Libro,
  { inicio, fin }: RangoOsis,
) {
  const cita = [libro.slug, inicio.capitulo];
  if (inicio.versiculo !== undefined) {
    cita.push(inicio.versiculo);
    if (inicio.capitulo !== fin.capitulo)
      cita.push(fin.capitulo, fin.versiculo);
    else if (inicio.versiculo !== fin.versiculo) cita.push(fin.versiculo);
  }
  const prefijo = cita.join("-") + "-";
  return (
    final.startsWith(prefijo) &&
    /^[a-z]+(?:-[a-z]+){1,4}$/.test(final.slice(prefijo.length))
  );
}

function libro({ slug, deuterocanonico, testamento }: Libro) {
  return rutasFijas[deuterocanonico ? "apocrifos" : testamento] + slug + "/";
}

function capitulo(obra: Libro, final: string) {
  return libro(obra) + final + "/";
}

export const rutasBiblicas = {
  libro,
  capitulo,
  articulo: (obra: Libro, cap: string, final: string) =>
    capitulo(obra, cap) + final + "/",
  // Bajo un solo prefijo, el contador del panel puede atenderlos (DEC-027).
  markdown: (rutaArticulo: string) => "/agentes" + rutaArticulo + "index.md",
  ancla: (rutaCapitulo: string, versiculo: number) =>
    rutaCapitulo + "#v" + versiculo,
};
