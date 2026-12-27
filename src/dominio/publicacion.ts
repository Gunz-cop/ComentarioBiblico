import type { Comentario } from "../contratos/comentario.ts";
import type { EstadoEditorial } from "../contratos/editorial.ts";
import { anclaSegmento, type GlosasVersiculo } from "../contratos/glosas.ts";
import type { Palabra } from "../contratos/interlineal.ts";
import { analizarEnLinea } from "./en-linea.ts";

export type Modo = "produccion" | "preview" | "test";
export interface PiezaEditorial {
  estado: EstadoEditorial;
}

export function esPublicable(
  pieza: PiezaEditorial | GlosasVersiculo,
  modo: Modo,
  palabras?: readonly Palabra[],
) {
  if (!("glosas" in pieza))
    return modo !== "produccion" || pieza.estado === "publicado";
  if (!palabras?.length || palabras.some(({ osis }) => osis !== pieza.osis))
    return false;
  if (modo === "produccion" && pieza.estado === "borrador") return false;
  const anclas = new Set(pieza.glosas.map(anclaSegmento));
  const segmentos = palabras.flatMap(({ segmentos }) => segmentos);
  return (
    anclas.size === segmentos.length &&
    pieza.glosas.length === anclas.size &&
    segmentos.every(({ procedencia }) => anclas.has(anclaSegmento(procedencia)))
  );
}

export function esSustancial(comentario: Comentario) {
  const { explicacion, notasLinguisticas, contexto } = comentario.secciones;
  return Boolean(
    explicacion?.some(({ texto }) =>
      analizarEnLinea(texto).some(
        ({ tipo, texto: contenido }) =>
          tipo !== "ref" && /[\p{L}\p{N}]/u.test(contenido),
      ),
    ) &&
    (notasLinguisticas?.some(({ tipo }) => tipo === "linguistica") ||
      contexto?.length),
  );
}

export function tieneRutaPropia(comentario: Comentario, modo: Modo) {
  return (
    (comentario.tipo === "versiculo" || comentario.tipo === "pericopa") &&
    esPublicable(comentario, modo) &&
    esSustancial(comentario)
  );
}
