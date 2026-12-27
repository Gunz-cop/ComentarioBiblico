import type { Comentario } from "../contratos/comentario.ts";
import type { EstadoEditorial } from "../contratos/editorial.ts";
import { analizarEnLinea } from "./en-linea.ts";

export type Modo = "produccion" | "preview" | "test";
export interface PiezaEditorial {
  estado: EstadoEditorial;
  clase?: "glosa";
}

export function esPublicable(pieza: PiezaEditorial, modo: Modo) {
  return (
    modo !== "produccion" ||
    pieza.estado === "publicado" ||
    (pieza.clase === "glosa" && pieza.estado === "aprobado")
  );
}

export function esSustancial(comentario: Comentario) {
  const { explicacion, notasLinguisticas, contexto } = comentario.secciones;
  return (
    comentario.estado === "publicado" &&
    Boolean(
      explicacion?.some(({ texto }) =>
        analizarEnLinea(texto).some(
          ({ tipo, texto: contenido }) =>
            tipo !== "ref" && /[\p{L}\p{N}]/u.test(contenido),
        ),
      ) &&
      (notasLinguisticas?.some(({ tipo }) => tipo === "linguistica") ||
        contexto?.length),
    )
  );
}

export function tieneRutaPropia(versiculo: Comentario, modo: Modo) {
  return (
    versiculo.tipo === "versiculo" &&
    esPublicable(versiculo, modo) &&
    esSustancial(versiculo)
  );
}
