import { z } from "astro/zod";
import { portadas } from "./ficha.ts";
import { metadatosRevision, textoObligatorio } from "./editorial.ts";

export const esquemaPortada = z.strictObject({
  ...metadatosRevision,
  pagina: z.enum(portadas),
  texto: textoObligatorio,
  fuentes: z
    .array(textoObligatorio)
    .min(1)
    .refine((ids) => new Set(ids).size === ids.length, "No repitas fuentes."),
});
export type Portada = z.infer<typeof esquemaPortada>;
