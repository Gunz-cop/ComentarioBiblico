import type { Ficha } from "../contratos/ficha.ts";
import { prepararArticulo } from "./articulo.ts";
import { parsearOsis } from "./osis.ts";
import { articulos, datos, versiculos } from "./paginas.ts";
import { redaccionVisible } from "./redaccion.ts";

/** Reúne solo lo visible para que todas las representaciones compartan revisión. */
export function prepararPagina(ficha: Ficha) {
  const { pagina } = ficha;
  const articulo = articulos.get(pagina);
  const preparado = articulo && prepararArticulo(articulo);
  const ref =
    "rotulo" in ficha && ficha.rotulo
      ? parsearOsis(pagina, datos.canon).inicio
      : undefined;
  const versos = ref ? versiculos(ref.libro, ref.capitulo!) : [];
  const redaccion = preparado
    ? { pieza: articulo, notas: preparado.notas }
    : redaccionVisible(pagina);
  const fechaRevision = [
    ficha,
    redaccion.pieza,
    ...(preparado?.versos ?? versos).map((v) => v.hebreo?.glosas),
  ]
    .map((pieza) => pieza?.fechaRevision)
    .filter((f) => typeof f === "string")
    .sort()
    .at(-1);
  return { articulo, preparado, versos, redaccion, fechaRevision };
}
