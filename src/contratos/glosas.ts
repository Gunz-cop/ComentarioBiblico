import { z } from "astro/zod";
import { metadatosRevision, textoObligatorio } from "./editorial.ts";
import { idOrigenOshb, indiceSegmento } from "./interlineal.ts";
import { osisVersiculo } from "./texto.ts";

const glosa = {
  idPalabra: idOrigenOshb,
  indice: indiceSegmento,
  texto: textoObligatorio,
  sentido: textoObligatorio.optional(),
};
const esquemaGlosa = z.discriminatedUnion("tipo", [
  z.strictObject({
    ...glosa,
    tipo: z.literal("traduccion"),
    flexion: z.literal(true).optional(),
    desvio: z.strictObject({ motivo: textoObligatorio }).optional(),
  }),
  z.strictObject({ ...glosa, tipo: z.literal("funcion") }),
]);
export const anclaSegmento = ({
  idPalabra,
  indice,
}: {
  idPalabra: string;
  indice: number;
}) => `${idPalabra}:${indice}`;

export const esquemaGlosas = z
  .strictObject({
    ...metadatosRevision,
    osis: osisVersiculo,
    glosas: z.array(esquemaGlosa).min(1),
  })
  .superRefine(({ glosas }, ctx) => {
    const anclas = new Set<string>();
    for (const [indice, pieza] of glosas.entries()) {
      const clave = anclaSegmento(pieza);
      if (anclas.has(clave)) {
        ctx.addIssue({
          code: "custom",
          path: ["glosas", indice],
          message: "Cada segmento admite una sola glosa.",
        });
      }
      anclas.add(clave);
      if (
        pieza.tipo === "traduccion" &&
        pieza.flexion &&
        (!pieza.sentido || pieza.desvio)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["glosas", indice, "flexion"],
          message: "La flexión exige sentido y es incompatible con un desvío.",
        });
      }
    }
  });
export type Glosa = z.infer<typeof esquemaGlosa>;
export type GlosasVersiculo = z.infer<typeof esquemaGlosas>;
