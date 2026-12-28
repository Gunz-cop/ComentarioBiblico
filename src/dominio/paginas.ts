import { cargarRepositorio, mostrarHallazgo } from "../validacion/archivos.ts";
import { indexarRutas } from "./silo.ts";
import { esPublicable } from "./publicacion.ts";
import { formatearOsis } from "./osis.ts";
import type { Libro } from "../contratos/canon.ts";

export const modo = import.meta.env.SITIO_MODO;
export const datos = cargarRepositorio(process.cwd());
if (datos.hallazgos.length)
  throw new Error(datos.hallazgos.map(mostrarHallazgo).join("\n"));
export const libros = datos.canon.libros
  .filter((l) => !l.deuterocanonico)
  .sort((a, b) => a.orden - b.orden);
// En esta fase solo se generan portadas, libros y capítulos.
export const rutas = indexarRutas(datos.canon, datos.fichas, [], modo);
export const paginas = datos.fichas.filter((f) => rutas.has(f.pagina));
const titulos = new Map(paginas.map((f) => [f.pagina, f.titulo]));
export const nombres = {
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
