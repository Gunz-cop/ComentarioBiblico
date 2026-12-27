import { z } from "astro/zod";
import { metadatosRevision, textoObligatorio } from "./editorial.ts";

const cita = z.strictObject({
  id: textoObligatorio,
  localizador: textoObligatorio.optional(),
});
export const esquemaAfirmacion = z.strictObject({
  texto: textoObligatorio,
  tipo: z.enum(["linguistica", "historica", "literaria", "interpretativa"]),
  refs: z.array(textoObligatorio).optional(),
  fuentes: z.array(cita).optional(),
  atribucion: textoObligatorio.optional(),
});
export const esquemaComentario = z.strictObject({
  ...metadatosRevision,
  tipo: z.enum(["libro", "capitulo", "pericopa", "versiculo"]),
  ancla: textoObligatorio,
  asistidoPorIA: z.boolean(),
  versionEsquema: z.literal(1),
  fuentes: z.array(textoObligatorio),
  secciones: z.strictObject({
    explicacion: z.array(esquemaAfirmacion).optional(),
    notasLinguisticas: z.array(esquemaAfirmacion).optional(),
    contexto: z.array(esquemaAfirmacion).optional(),
    otrasLecturas: z.array(esquemaAfirmacion).optional(),
  }),
});
export type Comentario = z.infer<typeof esquemaComentario>;
