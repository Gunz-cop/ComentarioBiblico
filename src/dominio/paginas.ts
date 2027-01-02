import { rutasBiblicas } from "./rutas.ts";
import { resolverModo } from "../../scripts/verificar/modo.ts";
import { cargarRepositorio, mostrarHallazgo } from "../validacion/archivos.ts";
import { indexarRutas } from "./silo.ts";
import { esPublicable, tieneRutaPropia } from "./publicacion.ts";
import type { Comentario } from "../contratos/comentario.ts";
import { aUrl, libroCanon, parsearOsis, formatearOsis } from "./osis.ts";
import type { Libro } from "../contratos/canon.ts";

export const { modo } = resolverModo(
  process.env.SITIO_MODO,
  process.env.SITIO_URL,
);
export const datos = cargarRepositorio(process.cwd());
if (datos.hallazgos.length)
  throw new Error(datos.hallazgos.map(mostrarHallazgo).join("\n"));
export const libros = datos.canon.libros
  .filter((l) => !l.deuterocanonico)
  .sort((a, b) => a.orden - b.orden);
const comentarios = [...datos.redaccion.values()].filter(
  (p): p is Comentario => "secciones" in p,
);
export const rutas = indexarRutas(
  datos.canon,
  datos.fichas,
  comentarios,
  modo,
  datos.redaccion,
);
// Una ruta de respaldo hacia un rango no genera una segunda página.
export const paginas = datos.fichas.filter((f) => {
  if (!rutas.has(f.pagina) || !esPublicable(f, modo)) return false;
  if (!("final" in f) || f.rotulo) return true;
  const pieza = datos.redaccion.get(f.pagina);
  return pieza && "secciones" in pieza && tieneRutaPropia(pieza, modo);
});
const visibles = new Map(paginas.map((f) => [f.pagina, f]));
export const fichaDe = (pagina: string) => visibles.get(pagina);
export const articulos = new Map<string, Comentario>();
export const citadas = new Set<string>();
for (const { pagina } of paginas) {
  const pieza = datos.redaccion.get(pagina);
  if (!pieza || !esPublicable(pieza, modo)) continue;
  for (const id of pieza.fuentes) citadas.add(id);
  if ("secciones" in pieza && tieneRutaPropia(pieza, modo))
    articulos.set(pagina, pieza);
}
export const rutasMarkdown = new Map<string, string>();
if (modo !== "preview") {
  for (const pagina of articulos.keys())
    rutasMarkdown.set(pagina, rutasBiblicas.markdown(rutas.get(pagina)!));
}
for (const { pieza } of datos.lemas.values()) {
  if (esPublicable(pieza, modo))
    for (const sentido of pieza.sentidos)
      for (const id of sentido.fuentes) citadas.add(id);
}
const titulos = new Map(
  paginas.map((f) => [f.pagina, "rotulo" in f ? f.rotulo : undefined]),
);
export function cita(osis: string) {
  const { inicio, fin } = parsearOsis(osis, datos.canon);
  let texto = libroCanon(inicio, datos.canon).nombre;
  if (inicio.capitulo) texto += " " + inicio.capitulo;
  if (inicio.versiculo) texto += ":" + inicio.versiculo;
  if (inicio.capitulo !== fin.capitulo)
    texto += "–" + fin.capitulo + (fin.versiculo ? ":" + fin.versiculo : "");
  else if (inicio.versiculo !== fin.versiculo) texto += "–" + fin.versiculo;
  return { texto, url: rutas.get(osis) ?? aUrl(inicio, rutas) };
}

export const nombres = {
  metodologia: "Metodología",
  fuentes: "Fuentes",
  acercaDe: "Acerca de",
  privacidad: "Privacidad",
  inicio: "Inicio",
  antiguo: "Antiguo Testamento",
  nuevo: "Nuevo Testamento",
  apocrifos: "Libros apócrifos",
};

export function capitulos(libro: Libro) {
  return Array.from({ length: libro.capitulos }, (_, i) => {
    const numero = i + 1;
    const id = formatearOsis({ libro: libro.osis, capitulo: numero });
    return { numero, url: rutas.get(id), titulo: titulos.get(id) };
  });
}
export type Capitulo = ReturnType<typeof capitulos>[number];

export function versiculos(libro: string, capitulo: number) {
  const total = datos.canon.versificacion?.[libro]?.[capitulo - 1];
  if (!total) throw new Error("Falta versificación");
  return Array.from({ length: total }, (_, i) => {
    const numero = i + 1;
    const osis = formatearOsis({ libro, capitulo, versiculo: numero });
    const texto = datos.lectura.get(osis);
    if (!texto) throw new Error("Falta texto de " + osis);
    const glosas = datos.glosas.get(osis);
    const palabras = datos.interlineales.get(osis)?.palabras;
    const hebreo =
      palabras && glosas && esPublicable(glosas, modo, palabras)
        ? { palabras, glosas }
        : undefined;
    return { numero, osis, texto, hebreo, comentario: rutas.get(osis) };
  });
}
