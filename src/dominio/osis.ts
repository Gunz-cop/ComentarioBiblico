import type { Canon } from "../contratos/canon.ts";
import { rutasBiblicas } from "./rutas.ts";

export interface ReferenciaOsis {
  libro: string;
  capitulo?: number;
  versiculo?: number;
}
export interface RangoOsis {
  inicio: ReferenciaOsis;
  fin: ReferenciaOsis;
}

const patron = /^([1-4]?[A-Z][A-Za-z]+)(?:\.([1-9]\d*)(?:\.([1-9]\d*))?)?$/;

function leerExtremo(texto: string): ReferenciaOsis {
  const partes = patron.exec(texto);
  if (!partes) throw new Error("Usa Libro, Libro.C o Libro.C.V.");
  const [, libro, capitulo, versiculo] = partes;
  const ref: ReferenciaOsis = { libro };
  if (capitulo) ref.capitulo = Number(capitulo);
  if (versiculo) ref.versiculo = Number(versiculo);
  if (
    [ref.capitulo, ref.versiculo].some(
      (n) => n !== undefined && !Number.isSafeInteger(n),
    )
  ) {
    throw new Error("Usa números de capítulo y versículo válidos.");
  }
  return ref;
}

function libroCanon(ref: ReferenciaOsis, canon: Canon) {
  const libro = canon.libros.find(({ osis }) => osis === ref.libro);
  if (!libro) throw new Error("Usa un identificador de libro del canon.");
  return libro;
}

function validarExtremo(ref: ReferenciaOsis, canon: Canon) {
  const libro = libroCanon(ref, canon);
  if (ref.capitulo === undefined) return;
  if (ref.capitulo > libro.capitulos)
    throw new Error("Corrige el capítulo según el canon.");
  if (ref.versiculo === undefined) return;
  const limite = canon.versificacion?.[ref.libro]?.[ref.capitulo - 1];
  if (limite === undefined)
    throw new Error(
      "Proporciona la versificación del capítulo para verificar la referencia.",
    );
  if (ref.versiculo > limite)
    throw new Error(
      "Corrige el versículo según la versificación del capítulo.",
    );
}

function compararPosicion(a: ReferenciaOsis, b: ReferenciaOsis) {
  return (
    (a.capitulo ?? 0) - (b.capitulo ?? 0) ||
    (a.versiculo ?? 0) - (b.versiculo ?? 0)
  );
}

export function compararOsis(
  a: ReferenciaOsis,
  b: ReferenciaOsis,
  canon: Canon,
) {
  return (
    libroCanon(a, canon).orden - libroCanon(b, canon).orden ||
    compararPosicion(a, b)
  );
}

export function parsearOsis(texto: string, canon: Canon): RangoOsis {
  const [primero, ultimo, ...resto] = texto.split("-");
  if (resto.length) throw new Error("Usa un solo separador de rango.");
  const inicio = leerExtremo(primero);
  const fin = ultimo === undefined ? inicio : leerExtremo(ultimo);
  if (
    inicio.libro !== fin.libro ||
    (inicio.capitulo === undefined) !== (fin.capitulo === undefined) ||
    (inicio.versiculo === undefined) !== (fin.versiculo === undefined) ||
    compararPosicion(inicio, fin) > 0
  ) {
    throw new Error("Usa extremos ordenados, del mismo libro y nivel.");
  }
  validarExtremo(inicio, canon);
  validarExtremo(fin, canon);
  return { inicio, fin };
}

export function formatearOsis(ref: ReferenciaOsis | RangoOsis): string {
  if ("inicio" in ref) {
    const inicio = formatearOsis(ref.inicio);
    const fin = formatearOsis(ref.fin);
    return inicio === fin ? inicio : `${inicio}-${fin}`;
  }
  return [ref.libro, ref.capitulo, ref.versiculo]
    .filter((parte) => parte !== undefined)
    .join(".");
}

export function contiene({ inicio, fin }: RangoOsis, ref: ReferenciaOsis) {
  if (ref.libro !== inicio.libro) return false;
  if (inicio.capitulo === undefined) return true;
  if (ref.capitulo === undefined) return false;
  if (inicio.versiculo === undefined)
    return ref.capitulo >= inicio.capitulo && ref.capitulo <= fin.capitulo!;
  return (
    ref.versiculo !== undefined &&
    compararPosicion(inicio, ref) <= 0 &&
    compararPosicion(ref, fin) <= 0
  );
}

export function expandirRango(
  { inicio, fin }: RangoOsis,
  canon: Canon,
): ReferenciaOsis[] {
  if (inicio.capitulo === undefined) return [inicio];
  const referencias: ReferenciaOsis[] = [];
  for (let capitulo = inicio.capitulo; capitulo <= fin.capitulo!; capitulo++) {
    if (inicio.versiculo === undefined) {
      referencias.push({ libro: inicio.libro, capitulo });
      continue;
    }
    const limite = canon.versificacion?.[inicio.libro]?.[capitulo - 1];
    if (limite === undefined)
      throw new Error(
        "Proporciona la versificación de todos los capítulos del rango.",
      );
    const desde = capitulo === inicio.capitulo ? inicio.versiculo : 1;
    const hasta = capitulo === fin.capitulo ? fin.versiculo! : limite;
    for (let versiculo = desde; versiculo <= hasta; versiculo++) {
      referencias.push({ libro: inicio.libro, capitulo, versiculo });
    }
  }
  return referencias;
}

export function aSlug(ref: ReferenciaOsis, canon: Canon) {
  return libroCanon(ref, canon).slug;
}

export function aUrl(
  ref: ReferenciaOsis,
  canon: Canon,
  publicados: ReadonlySet<string>,
): string | undefined {
  const slug = aSlug(ref, canon);
  if (ref.capitulo === undefined) {
    return publicados.has(ref.libro) ? rutasBiblicas.libro(slug) : undefined;
  }
  if (ref.versiculo !== undefined && publicados.has(formatearOsis(ref))) {
    return rutasBiblicas.versiculo(slug, ref.capitulo, ref.versiculo);
  }
  if (
    !publicados.has(formatearOsis({ libro: ref.libro, capitulo: ref.capitulo }))
  ) {
    return undefined;
  }
  return ref.versiculo === undefined
    ? rutasBiblicas.capitulo(slug, ref.capitulo)
    : rutasBiblicas.ancla(slug, ref.capitulo, ref.versiculo);
}
