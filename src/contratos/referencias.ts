import { z } from "astro/zod";
import { textoObligatorio } from "./editorial.ts";

export const esquemaReferencia = z.strictObject({
  nota: textoObligatorio.optional(),
  origen: textoObligatorio,
  destino: textoObligatorio,
  tipo: z.enum(["cita", "alusion", "paralelo", "tematica"]),
  procedencia: z.enum(["editorial", "importada"]),
  fuentes: z.array(textoObligatorio).optional(),
});
export type ReferenciaCruzada = z.infer<typeof esquemaReferencia>;
