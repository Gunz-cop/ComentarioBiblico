import type { Canon } from "../contratos/canon.ts";
import type { Comentario } from "../contratos/comentario.ts";
import { fijas, institucionales, type Ficha } from "../contratos/ficha.ts";
import {
  claveCapitulo,
  expandirRango,
  formatearOsis,
  libroCanon,
  parsearOsis,
} from "./osis.ts";
import { esPublicable, tieneRutaPropia, type Modo } from "./publicacion.ts";
import { rutasBiblicas, rutasFijas } from "./rutas.ts";

export function rutaFicha(
  ficha: Ficha,
  canon: Canon,
  fichas: ReadonlyMap<string, Ficha>,
) {
  const portada = fijas.find((p) => p === ficha.pagina);
  if (portada) return rutasFijas[portada];
  const { inicio } = parsearOsis(ficha.pagina, canon);
  const libro = libroCanon(inicio, canon);
  if (!("final" in ficha)) return rutasBiblicas.libro(libro);
  if (!inicio.versiculo) return rutasBiblicas.capitulo(libro, ficha.final);
  const capitulo = fichas.get(claveCapitulo(inicio));
  if (capitulo && "final" in capitulo)
    return rutasBiblicas.articulo(libro, capitulo.final, ficha.final);
}

// Consume colecciones ya validadas. La ficha puede preceder a la redacción del artículo.
export function indexarRutas(
  canon: Canon,
  fichas: readonly Ficha[],
  comentarios: readonly Comentario[],
  modo: Modo,
  piezas: ReadonlyMap<string, { estado: Ficha["estado"] }> = new Map(),
) {
  const visibles = new Map(
    fichas.filter((f) => esPublicable(f, modo)).map((f) => [f.pagina, f]),
  );
  const articulos = new Set(
    comentarios
      .filter((c) => tieneRutaPropia(c, modo))
      .map((c) => formatearOsis(parsearOsis(c.ancla, canon))),
  );
  const propias = new Map<string, string>();
  const rangos = new Map<string, string>();
  for (const ficha of visibles.values()) {
    const { pagina } = ficha;
    if (institucionales.some((p) => p === pagina)) {
      const pieza = piezas.get(pagina);
      if (!pieza || !esPublicable(pieza, modo)) continue;
    }
    const ruta = rutaFicha(ficha, canon, visibles);
    if (!ruta) continue;
    if ("final" in ficha) {
      const rango = parsearOsis(pagina, canon);
      if (rango.inicio.versiculo) {
        if (!articulos.has(pagina)) continue;
        if (pagina.includes("-")) {
          for (const ref of expandirRango(rango, canon))
            rangos.set(formatearOsis(ref), ruta);
        }
      }
    }
    propias.set(pagina, ruta);
  }
  return new Map([...rangos, ...propias]);
}
