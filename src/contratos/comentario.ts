import { z } from "astro/zod";
import { metadatosRevision, textoObligatorio } from "./editorial.ts";

const cita = z.strictObject({
  id: textoObligatorio,
  localizador: textoObligatorio.optional(),
});
export const esquemaAfirmacion = z.strictObject({
  texto: textoObligatorio,
  subtitulo: textoObligatorio.optional(),
  tipo: z.enum(["linguistica", "historica", "literaria", "interpretativa"]),
  refs: z.array(textoObligatorio).optional(),
  fuentes: z.array(cita).optional(),
  atribucion: textoObligatorio.optional(),
});
// Una lectura entra en «Quién lo lee cómo» cuando dice qué pregunta responde y quién la sigue.
export const esquemaLectura = esquemaAfirmacion.extend({
  pregunta: textoObligatorio.optional(),
  autores: z.array(textoObligatorio).min(1).optional(),
});
// «Por qué tu Biblia dice eso»: una palabra hebrea y cómo la pone cada Biblia.
export const esquemaTraduccion = z.strictObject({
  idOrigen: textoObligatorio,
  versiones: z
    .array(
      z.strictObject({
        expresion: textoObligatorio,
        biblias: z.array(cita.required({ localizador: true })).min(1),
      }),
    )
    .min(2),
  afirmaciones: z.array(esquemaAfirmacion).min(1),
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
    preguntas: z
      .array(esquemaAfirmacion.required({ subtitulo: true }))
      .optional(),
    // Una sola palabra por artículo. La lista repite la forma de «palabras».
    traducciones: z.array(esquemaTraduccion).length(1).optional(),
    notasLinguisticas: z.array(esquemaAfirmacion).optional(),
    contexto: z.array(esquemaAfirmacion).optional(),
    sucesos: z.array(esquemaAfirmacion).optional(),
    profecia: z.array(esquemaAfirmacion).optional(),
    palabras: z
      .array(
        z.strictObject({
          idOrigen: textoObligatorio,
          afirmaciones: z.array(esquemaAfirmacion).min(1),
        }),
      )
      .optional(),
    otrasLecturas: z.array(esquemaLectura).optional(),
  }),
});
export type Lectura = z.infer<typeof esquemaLectura>;
export type Comentario = z.infer<typeof esquemaComentario>;
