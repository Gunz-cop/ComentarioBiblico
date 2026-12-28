import { z } from "astro/zod";
import { esquemaAfirmacion } from "./comentario.ts";
import { fijas } from "./ficha.ts";
import { metadatosRevision, textoObligatorio } from "./editorial.ts";

export const esquemaPortada = z.strictObject({
  ...metadatosRevision,
  pagina: z.enum(fijas),
  afirmaciones: z.array(esquemaAfirmacion).min(1),
  fuentes: z
    .array(textoObligatorio)
    .refine((ids) => new Set(ids).size === ids.length, "No repitas fuentes."),
});
export type Portada = z.infer<typeof esquemaPortada>;
