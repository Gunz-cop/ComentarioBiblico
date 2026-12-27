import { z } from "astro/zod";
import { idLema } from "../contratos/interlineal.ts";
import { esquemaVersificacion } from "../contratos/canon.ts";
import { leerArchivo, leerEsquema, mostrarHallazgo } from "./archivos.ts";

const esquemaInsumos = z.strictObject({
  versificacion: esquemaVersificacion.optional(),
  lemas: z.array(idLema).optional(),
  textos: z.record(z.string(), z.string()).optional(),
});

export function leerInsumos(archivo?: string) {
  if (!archivo) return {};
  const errores: string[] = [];
  let dato;
  try {
    dato = leerArchivo(archivo);
  } catch (error) {
    throw new Error(
      mostrarHallazgo({
        archivo,
        campo: "$",
        regla: "Formato",
        correccion: `Corrige el archivo de insumos. ${(error as Error).message}`,
      }),
    );
  }
  const insumos = leerEsquema(
    esquemaInsumos,
    dato,
    (campo, regla, correccion) => {
      errores.push(mostrarHallazgo({ archivo, campo, regla, correccion }));
    },
  );
  if (!insumos) throw new Error(errores.join("\n"));
  return {
    versificacion: insumos.versificacion,
    lemas: insumos.lemas && new Set(insumos.lemas),
    textos: insumos.textos && new Map(Object.entries(insumos.textos)),
  };
}
