import { z } from "astro/zod";
import { fechaEditorial, textoObligatorio } from "./editorial.ts";

export const osisVersiculo = z
  .string()
  .regex(/^(?:[1-4])?[A-Z][A-Za-z]+\.[1-9]\d*\.[1-9]\d*$/u);
const palabra = z.string().regex(/^[\p{L}\p{M}]+$/u);

export const esquemaCambioTexto = z
  .strictObject({
    antes: palabra,
    despues: palabra,
    tipo: z.enum(["ortografia", "palabra"]),
    versiculos: z.array(osisVersiculo).min(1).optional(),
  })
  .refine(
    ({ antes, despues }) => antes !== despues,
    "Indica un cambio efectivo.",
  );

const politicaOrtografica = z
  .array(esquemaCambioTexto)
  .superRefine((cambios, ctx) => {
    const vistos = new Map<string, Set<string>>();
    for (const [indice, { antes, versiculos }] of cambios.entries()) {
      const destinos = vistos.get(antes) ?? new Set<string>();
      for (const destino of versiculos ?? ["*"]) {
        if (
          destinos.has(destino) ||
          destinos.has("*") ||
          (destino === "*" && destinos.size)
        ) {
          ctx.addIssue({
            code: "custom",
            path: [indice],
            message: "Cada palabra admite un solo cambio por versículo.",
          });
        }
        destinos.add(destino);
      }
      vistos.set(antes, destinos);
    }
  });

export const esquemaProcedencia = z.strictObject({
  nombre: textoObligatorio,
  version: textoObligatorio,
  url: z.url({ protocol: /^https?$/u }),
  licencia: textoObligatorio,
  fechaObtencion: fechaEditorial,
  atribucion: textoObligatorio,
  sha256: z
    .string()
    .regex(/^[0-9a-f]{64}$/u)
    .optional(),
  copia: z.url({ protocol: /^https?$/u }).optional(),
  cambios: textoObligatorio.optional(),
});

export const esquemaEdicion = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u),
  nombre: textoObligatorio,
  esquemaVersificacion: textoObligatorio,
  procedencia: esquemaProcedencia,
  politicaOrtografica,
  politicaNormalizacion: textoObligatorio,
  cotejo: z
    .strictObject({
      referencia: textoObligatorio,
      fecha: fechaEditorial,
      alcance: textoObligatorio,
    })
    .optional(),
});
export const esquemaVersiculoTexto = z.strictObject({
  osis: osisVersiculo,
  textoOriginal: z.string().min(1),
});

export type Edicion = z.infer<typeof esquemaEdicion>;
export type VersiculoTexto = z.infer<typeof esquemaVersiculoTexto>;

export function textoVisible(
  versiculo: VersiculoTexto,
  politica: Edicion["politicaOrtografica"],
) {
  const cambios = new Map(
    politica
      .filter(
        ({ versiculos }) => !versiculos || versiculos.includes(versiculo.osis),
      )
      .map(({ antes, despues }) => [antes, despues]),
  );
  return versiculo.textoOriginal.replace(
    /[\p{L}\p{M}\p{N}]+/gu,
    (original) => cambios.get(original) ?? original,
  );
}
