import { z } from "astro/zod";
import { metadatosRevision, textoObligatorio } from "./editorial.ts";
import { idLibro } from "./canon.ts";

export const portadas = ["inicio", "antiguo", "nuevo", "apocrifos"] as const;

export const institucionales = [
  "metodologia",
  "fuentes",
  "acercaDe",
  "privacidad",
] as const;
export const fijas = [...portadas, ...institucionales] as const;
const comunes = {
  ...metadatosRevision,
  titulo: textoObligatorio.max(60),
  descripcion: textoObligatorio.max(155),
  principal: textoObligatorio,
  secundarias: z.array(textoObligatorio).optional(),
};

export const esquemaFicha = z.union([
  z.strictObject({ ...comunes, pagina: z.union([z.enum(fijas), idLibro]) }),
  z
    .strictObject({
      ...comunes,
      pagina: textoObligatorio.regex(
        /^[1-4]?[A-Z][A-Za-z]+\.[1-9]\d*(?:\.[1-9]\d*(?:-[1-4]?[A-Z][A-Za-z]+\.[1-9]\d*\.[1-9]\d*)?)?$/,
      ),
      rotulo: textoObligatorio.max(60).optional(),
      final: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*-\d+(?:-[a-z]+){2,5}$/),
    })
    .refine(
      (f) => (f.pagina.split(".").length === 2) === !!f.rotulo,
      "Solo los capítulos requieren rótulo.",
    ),
]);

export type Ficha = z.infer<typeof esquemaFicha>;
