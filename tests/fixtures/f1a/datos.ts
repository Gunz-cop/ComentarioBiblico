import { z } from "astro/zod";
import { esquemaCanon } from "../../../src/contratos/canon.ts";
import { esquemaComentario } from "../../../src/contratos/comentario.ts";
import {
  metadatosRevision,
  textoObligatorio,
} from "../../../src/contratos/editorial.ts";
import { esquemaFuente } from "../../../src/contratos/fuentes.ts";
import { esquemaLexico } from "../../../src/contratos/lexico.ts";
import { esquemaReferencia } from "../../../src/contratos/referencias.ts";
import { huella, type Revision } from "../../../src/dominio/huella.ts";
import { leerArchivo } from "../../../src/validacion/archivos.ts";

import { leerInsumos } from "../../../src/validacion/insumos.ts";

const ruta = "tests/fixtures/f1a";
export const rutaInsumos = `${ruta}/insumos.json`;
const insumos = leerInsumos(rutaInsumos);
export const canon = {
  libros: esquemaCanon.parse(leerArchivo("data/canon/libros.json")),
  versificacion: insumos.versificacion,
};
export const anexoA = esquemaComentario.parse(
  leerArchivo(`${ruta}/anexo-a.yaml`),
);
export const anexoB = esquemaComentario.parse(
  leerArchivo(`${ruta}/anexo-b.yaml`),
);
export const fuente = esquemaFuente.parse({
  id: "fuente-ficticia",
  tipo: "gramatica",
  autor: "Autor ficticio",
  titulo: "Fuente de prueba",
  edicion: "1",
  anio: 2000,
  verificadaPor: "Revisor ficticio",
  fechaVerificacion: "2026-12-27",
});
export const lexico = esquemaLexico.parse({
  lema: "lema-fixture",
  forma: "forma sintética",
  sentidos: [{ id: "s1", glosa: "Glosa sintética", fuentes: [fuente.id] }],
  estado: "borrador",
  revisadoPor: null,
  fechaRevision: null,
  huellaRevisada: null,
});
export const directa = esquemaReferencia.parse({
  origen: "Gen.1.1",
  destino: "Gen.2.4",
  tipo: "paralelo",
  procedencia: "editorial",
});
export const textoSintetico = insumos.textos!.get("Gen.1.1")!;
export const contexto = {
  ...insumos,
  canon,
  fuentes: new Map([[fuente.id, fuente]]),
};

const esquemaGlosasFixture = z.strictObject({
  ...metadatosRevision,
  versiculo: textoObligatorio,
  glosas: z.array(
    z.strictObject({ segmento: textoObligatorio, texto: textoObligatorio }),
  ),
});

export const glosas = esquemaGlosasFixture.parse({
  versiculo: "Gen.1.3",
  glosas: [
    { segmento: "segmento-a", texto: "CENTINELA-BORRADOR-GLOSA" },
    { segmento: "segmento-b", texto: "Caso sintético" },
  ],
  estado: "borrador",
  revisadoPor: null,
  fechaRevision: null,
  huellaRevisada: null,
});

export function revisada<T extends Revision>(
  pieza: T,
  estado: "aprobado" | "publicado" = "aprobado",
) {
  return {
    ...pieza,
    estado,
    revisadoPor: "Revisor ficticio",
    fechaRevision: "2026-12-27",
    huellaRevisada: huella(pieza),
  };
}
