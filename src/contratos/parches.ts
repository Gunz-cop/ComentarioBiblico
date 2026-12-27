import { z } from "astro/zod";
import { textoObligatorio } from "./editorial.ts";
import { etiquetaOshb, idOrigenOshb } from "./interlineal.ts";

export const esquemaParche = z
  .strictObject({
    idOrigen: idOrigenOshb,
    campo: z.string().regex(/^segmentos\.(?:0|[1-9]\d*)\.etiqueta\.valor$/u),
    valorAnterior: etiquetaOshb.shape.valor,
    valorNuevo: etiquetaOshb.shape.valor,
    motivo: textoObligatorio,
    fuente: textoObligatorio,
  })
  .refine(
    ({ valorAnterior, valorNuevo }) => valorAnterior !== valorNuevo,
    "Indica un cambio efectivo.",
  );
export type Parche = z.infer<typeof esquemaParche>;

export function aplicarParche(parche: Parche, valorOrigen: string | undefined) {
  if (valorOrigen !== parche.valorAnterior) {
    throw new Error(
      `RD-003: parche vencido para ${parche.idOrigen}.${parche.campo}.`,
    );
  }
  return parche.valorNuevo;
}
