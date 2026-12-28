import { z } from "astro/zod";
import { fechaEditorial, textoObligatorio } from "./editorial.ts";

const urlPropia = z.url({ protocol: /^https$/u });

const esquemaObra = z.strictObject({
  "@type": z.literal("CreativeWork"),
  name: textoObligatorio,
  creditText: textoObligatorio.optional(),
  url: z.url({ protocol: /^https?$/u }).optional(),
});

export const esquemaMigas = z.strictObject({
  "@type": z.literal("BreadcrumbList"),
  itemListElement: z
    .array(
      z.strictObject({
        "@type": z.literal("ListItem"),
        position: z.int().positive(),
        name: textoObligatorio,
        item: urlPropia,
      }),
    )
    .min(1)
    .refine(
      (pasos) => pasos.every(({ position }, i) => position === i + 1),
      "Numera las migas desde 1 y sin saltos.",
    )
    .refine(
      (pasos) => new Set(pasos.map(({ item }) => item)).size === pasos.length,
      "Cada miga lleva a una página distinta.",
    ),
});

// Sin revisión registrada no hay fecha: nunca se sustituye por la de compilación.
export const esquemaArticulo = z.strictObject({
  "@type": z.literal("Article"),
  headline: textoObligatorio,
  description: textoObligatorio,
  url: urlPropia,
  inLanguage: z.literal("es"),
  dateModified: fechaEditorial.optional(),
  isBasedOn: esquemaObra,
  citation: z.array(esquemaObra).min(1).optional(),
});

export const esquemaJsonLd = z
  .strictObject({
    "@context": z.literal("https://schema.org"),
    "@graph": z.union([
      z.tuple([esquemaMigas]),
      z.tuple([esquemaMigas, esquemaArticulo]),
    ]),
  })
  .refine(
    ({ "@graph": [migas, articulo] }) =>
      !articulo || articulo.url === migas.itemListElement.at(-1)?.item,
    "La última miga y el artículo describen la misma página.",
  );

export type JsonLd = z.infer<typeof esquemaJsonLd>;
