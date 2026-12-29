import { comentarios } from "./lectura.ts";
import {
  cita,
  capitulos,
  datos,
  fichaDe,
  libros,
  modo,
  nombres,
  paginas,
  rutas,
  rutasMarkdown,
  versiculos,
} from "../dominio/paginas.ts";
import { formatearOsis } from "../dominio/osis.ts";
import type { Entrada, Indice } from "./agentes.ts";

export const hayMapa = modo !== "preview" && paginas.length > 0;

const fija = (id: keyof typeof nombres): Entrada[] => {
  const ficha = fichaDe(id);
  return ficha
    ? [
        {
          nombre: nombres[id],
          ruta: rutas.get(id),
          descripcion: ficha.descripcion,
        },
      ]
    : [];
};

/** Solo con Inicio publicado, y nunca en la vista previa (CT-13). */
export function prepararIndice(): Indice | undefined {
  const inicio = fichaDe("inicio");
  if (modo === "preview" || !inicio) return;
  const visibles = libros.flatMap((libro) => {
    const lista = capitulos(libro).filter((c) => c.url);
    const ruta = rutas.get(libro.osis);
    return ruta || lista.length ? [{ libro, ruta, lista }] : [];
  });
  const hayHebreo = visibles.some(({ libro, lista }) =>
    lista.some((c) => versiculos(libro.osis, c.numero).some((v) => v.hebreo)),
  );
  const { biblia, original } = datos;
  const ejemplo = comentarios[0];
  return {
    ejemplo: ejemplo
      ? {
          nombre: "Markdown de " + cita(ejemplo).texto,
          ruta: rutasMarkdown.get(ejemplo),
        }
      : undefined,
    proposito: inicio.descripcion,
    metodologia: fija("metodologia")[0],
    libros: visibles.map(({ libro, ruta, lista }) => ({
      nombre: libro.nombre,
      ruta,
      descripcion: fichaDe(libro.osis)?.descripcion,
      capitulos: lista.map(({ numero, url }) => ({
        nombre: libro.nombre + " " + numero,
        ruta: url,
        descripcion: fichaDe(
          formatearOsis({ libro: libro.osis, capitulo: numero }),
        )?.descripcion,
      })),
    })),
    otras: (
      ["antiguo", "nuevo", "apocrifos", "fuentes", "acercaDe"] as const
    ).flatMap(fija),
    licencias: [
      visibles.length && biblia && biblia.procedencia.atribucion,
      hayHebreo &&
        original &&
        `${original.atribucion}. ${original.licencia} ${original.cambios ?? ""}`.trim(),
    ].filter((l) => typeof l === "string"),
  };
}
