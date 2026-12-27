import { z } from "astro/zod";

export const textoObligatorio = z.string().trim().min(1);
export const estadoEditorial = z.enum(["borrador", "aprobado", "publicado"]);
export const fechaEditorial = z.iso.date();
export const metadatosRevision = {
  estado: estadoEditorial,
  revisadoPor: textoObligatorio.nullable(),
  fechaRevision: fechaEditorial.nullable(),
  huellaRevisada: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .nullable(),
};
export type EstadoEditorial = z.infer<typeof estadoEditorial>;
