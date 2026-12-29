import { z } from "astro/zod";
import { fechaEditorial, textoObligatorio } from "./editorial.ts";

export const esquemaFuente = z.strictObject({
  id: textoObligatorio,
  tipo: z.enum([
    "lexico",
    "gramatica",
    "comentario-academico",
    "comentario-clasico",
    "fuente-primaria-antigua",
    "edicion-del-texto",
  ]),
  autor: textoObligatorio,
  titulo: textoObligatorio,
  edicion: textoObligatorio,
  anio: z.int(),
  editorial: textoObligatorio.optional(),
  /** Nombre con que se cita una Biblia en «Por qué tu Biblia dice eso». */
  nombreCorto: textoObligatorio.optional(),
  url: z.url({ protocol: /^https?$/ }).optional(),
  licencia: textoObligatorio.optional(),
  verificadaPor: textoObligatorio.nullable(),
  fechaVerificacion: fechaEditorial.nullable(),
});
export type Fuente = z.infer<typeof esquemaFuente>;
