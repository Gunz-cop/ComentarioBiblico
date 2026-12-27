import { z } from "astro/zod";

export const idLibro = z.string().regex(/^(?:[1-4])?[A-Z][A-Za-z]+$/);
export const slugLibro = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const positivo = z.int().positive();
export const esquemaVersificacion = z.record(idLibro, z.array(positivo).min(1));
export const esquemaLibro = z.strictObject({
  osis: idLibro,
  slug: slugLibro,
  nombre: z.string().trim().min(1),
  nombreOriginal: z.string().trim().min(1),
  testamento: z.enum(["antiguo", "nuevo"]),
  seccion: slugLibro,
  orden: positivo,
  capitulos: positivo,
  deuterocanonico: z.boolean().default(false),
});
export type Libro = z.infer<typeof esquemaLibro>;

export const esquemaCanon = z.array(esquemaLibro).superRefine((libros, ctx) => {
  if (libros.filter((libro) => !libro.deuterocanonico).length !== 66) {
    ctx.addIssue({
      code: "custom",
      message: "Incluye los 66 libros del canon.",
    });
  }
  for (const campo of ["osis", "slug", "orden"] as const) {
    const vistos = new Set<string | number>();
    for (const [indice, libro] of libros.entries()) {
      if (vistos.has(libro[campo])) {
        ctx.addIssue({
          code: "custom",
          path: [indice, campo],
          message: "Usa un valor único.",
        });
      }
      vistos.add(libro[campo]);
    }
  }
});

export interface Canon {
  libros: readonly Libro[];
  versificacion?: Readonly<Record<string, readonly number[]>>;
}
