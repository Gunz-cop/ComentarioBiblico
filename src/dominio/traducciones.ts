import type { Comentario } from "../contratos/comentario.ts";
import type { Fuente } from "../contratos/fuentes.ts";

type Traduccion = NonNullable<Comentario["secciones"]["traducciones"]>[number];

/** El año acompaña siempre al nombre, sin repetirlo si ya lo lleva. */
export function nombreBiblia({ nombreCorto, titulo, anio }: Fuente) {
  const nombre = nombreCorto ?? titulo;
  return nombre.includes(String(anio)) ? nombre : `${nombre} (${anio})`;
}

/** Orden cronológico, para que la página no sugiera cuál traduce mejor. */
export function ordenarVersiones(
  { versiones }: Traduccion,
  fuentes: ReadonlyMap<string, Fuente>,
) {
  const anio = (id: string) => fuentes.get(id)?.anio ?? 0;
  return versiones
    .map(({ expresion, biblias }) => {
      const orden = [...biblias].sort((a, b) => anio(a.id) - anio(b.id));
      return {
        expresion,
        citas: { fuentes: orden },
        biblias: orden.map(({ id }) => {
          const fuente = fuentes.get(id);
          return fuente ? nombreBiblia(fuente) : id;
        }),
      };
    })
    .sort((a, b) => anio(a.citas.fuentes[0].id) - anio(b.citas.fuentes[0].id));
}
