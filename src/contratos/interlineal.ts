import { z } from "astro/zod";
import { osisVersiculo } from "./texto.ts";

export const sistemaOshb = "oshb";
export const etiquetaOshb = z.strictObject({
  sistema: z.literal(sistemaOshb),
  valor: z.string().regex(/^(?:[HA])?[ACDNPRSTV][A-Za-z0-9]*$/u),
});
export const idLema = z.string().regex(/^[1-9]\d*(?: [a-z])?$/u);
export type IdLema = z.infer<typeof idLema>;
const lemaImportado = z.string().regex(/^[1-9]\d*(?: [a-z])?\+?$/u);

export function idLemaLexico(lema: string): IdLema {
  return lema.replace(/\+$/u, "");
}
export const idOrigenOshb = z.string().regex(/^\d{2}[a-zA-Z0-9]{3}$/u);
export const indiceSegmento = z.int().nonnegative();

const importado = z.literal("importado");
const superficie = z
  .string()
  .regex(/^[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7\u05d0-\u05ea]+$/u)
  .regex(/[\u05d0-\u05ea]/u);
const segmento = {
  procedencia: z.strictObject({
    idPalabra: idOrigenOshb,
    indice: indiceSegmento,
  }),
  superficie,
  etiqueta: etiquetaOshb,
};
const origen = { superficie: importado, etiqueta: importado };
export const esquemaSegmento = z
  .discriminatedUnion("clase", [
    z.strictObject({
      ...segmento,
      clase: z.literal("base"),
      lema: lemaImportado,
      origen: z.strictObject({ ...origen, lema: importado }),
    }),
    z.strictObject({
      ...segmento,
      clase: z.literal("prefijo"),
      codigoPrefijo: z.string().regex(/^[a-z]$/u),
      origen: z.strictObject({ ...origen, codigoPrefijo: importado }),
    }),
    z.strictObject({
      ...segmento,
      clase: z.literal("sufijo"),
      lema: lemaImportado.optional(),
      origen: z.strictObject({ ...origen, lema: importado.optional() }),
    }),
  ])
  .refine(
    (dato) =>
      dato.clase !== "sufijo" ||
      Boolean(dato.lema) === Boolean(dato.origen.lema),
    "La procedencia del lema debe corresponder al dato.",
  );

const signosVisibles = ["\u05c0", "\u05c3"] as const;
const signosOshb = z.enum([...signosVisibles, "\u05e4", "\u05e1"]);

export const esquemaPalabra = z
  .strictObject({
    id: z.string().min(1),
    idOrigen: idOrigenOshb,
    osis: osisVersiculo,
    posicion: z.int().positive(),
    superficie,
    enlaceSiguiente: z.enum(["espacio", "maqaf", "ninguno"]),
    signos: z.array(signosOshb),
    segmentos: z.array(esquemaSegmento).min(1),
  })
  .superRefine((palabra, ctx) => {
    if (palabra.id !== `${palabra.osis}.${palabra.posicion}`) {
      ctx.addIssue({
        code: "custom",
        path: ["id"],
        message: "Deriva el ID interno del OSIS y la posición.",
      });
    }
    if (
      palabra.segmentos.map((dato) => dato.superficie).join("") !==
      palabra.superficie
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["superficie"],
        message:
          "Conserva la superficie y el orden de las marcas de los segmentos.",
      });
    }
    for (const [indice, dato] of palabra.segmentos.entries()) {
      if (
        dato.procedencia.idPalabra !== palabra.idOrigen ||
        dato.procedencia.indice !== indice
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["segmentos", indice, "procedencia"],
          message: "Conserva el ID de origen y el índice del segmento.",
        });
      }
    }
  });
export type Palabra = z.infer<typeof esquemaPalabra>;
export type Segmento = z.infer<typeof esquemaSegmento>;

export const esquemaInterlineal = z
  .array(esquemaPalabra)
  .min(1)
  .superRefine((palabras, ctx) => {
    const ids = new Set<string>();
    for (const [indice, dato] of palabras.entries()) {
      if (
        dato.osis !== palabras[0].osis ||
        dato.posicion !== indice + 1 ||
        ids.has(dato.idOrigen)
      ) {
        ctx.addIssue({
          code: "custom",
          path: [indice],
          message:
            "Reúne un solo versículo en orden lógico y sin IDs de origen repetidos.",
        });
      }
      if (
        (dato.enlaceSiguiente === "ninguno") !==
        (indice === palabras.length - 1)
      ) {
        ctx.addIssue({
          code: "custom",
          path: [indice, "enlaceSiguiente"],
          message: "Debe haber una palabra siguiente si hay espacio o maqaf.",
        });
      }
      ids.add(dato.idOrigen);
    }
  });

export function tokensGraficos(palabras: readonly Palabra[]) {
  const tokens: string[] = [];
  let texto = "";
  for (const palabra of palabras) {
    texto +=
      palabra.superficie +
      palabra.signos
        .filter((signo) => signosVisibles.some((visible) => visible === signo))
        .join("");
    if (palabra.enlaceSiguiente === "maqaf") texto += "\u05be";
    else {
      tokens.push(texto);
      texto = "";
    }
  }
  return tokens;
}
