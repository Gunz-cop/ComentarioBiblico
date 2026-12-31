import { z } from "astro/zod";
import { esquemaAfirmacion } from "./comentario.ts";
import { institucionales, portadas } from "./ficha.ts";
import { metadatosRevision, textoObligatorio } from "./editorial.ts";

const comunes = {
  ...metadatosRevision,
  fuentes: z
    .array(textoObligatorio)
    .refine((ids) => new Set(ids).size === ids.length, "No repitas fuentes."),
};
const afirmacionInstitucional = esquemaAfirmacion.extend({
  tipo: esquemaAfirmacion.shape.tipo.or(z.literal("institucional")),
});
export const esquemaPortada = z.discriminatedUnion("pagina", [
  z.strictObject({
    ...comunes,
    pagina: z.enum(portadas).exclude(["inicio"]),
    afirmaciones: z.array(esquemaAfirmacion).min(1),
  }),
  z.strictObject({
    ...comunes,
    pagina: z.enum(["inicio", ...institucionales]),
    afirmaciones: z.array(afirmacionInstitucional).min(1),
  }),
]);
export type Portada = z.infer<typeof esquemaPortada>;
