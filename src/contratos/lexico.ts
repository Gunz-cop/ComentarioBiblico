import { z } from "astro/zod";
import { metadatosRevision, textoObligatorio } from "./editorial.ts";
import { idLema } from "./interlineal.ts";

export const esquemaLexico = z.strictObject({
  ...metadatosRevision,
  lema: idLema,
  forma: textoObligatorio,
  sentidos: z
    .array(
      z.strictObject({
        id: textoObligatorio,
        glosa: textoObligatorio,
        notas: textoObligatorio.optional(),
        fuentes: z.array(textoObligatorio),
      }),
    )
    .min(1),
});
export type EntradaLexico = z.infer<typeof esquemaLexico>;
