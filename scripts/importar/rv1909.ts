import type { Libro } from "../../src/contratos/canon.ts";
import type { VersiculoTexto } from "../../src/contratos/texto.ts";
import { eventosXml, type Gramatica } from "./xml.ts";

const gramatica: Gramatica = {
  usfx: ["languageCode", "book"],
  book: ["id", "h", "toc", "p", "c", "v", "ve", "w", "add"],
  p: ["v", "ve", "w", "add"],
  add: ["w"],
};

// Correspondencia entre los códigos USFM del USFX y los IDs OSIS del canon.
const librosUsfx: Readonly<Record<string, string>> = {
  GEN: "Gen",
  EXO: "Exod",
  LEV: "Lev",
  NUM: "Num",
  DEU: "Deut",
  JOS: "Josh",
  JDG: "Judg",
  RUT: "Ruth",
  "1SA": "1Sam",
  "2SA": "2Sam",
  "1KI": "1Kgs",
  "2KI": "2Kgs",
  "1CH": "1Chr",
  "2CH": "2Chr",
  EZR: "Ezra",
  NEH: "Neh",
  EST: "Esth",
  JOB: "Job",
  PSA: "Ps",
  PRO: "Prov",
  ECC: "Eccl",
  SNG: "Song",
  ISA: "Isa",
  JER: "Jer",
  LAM: "Lam",
  EZK: "Ezek",
  DAN: "Dan",
  HOS: "Hos",
  JOL: "Joel",
  AMO: "Amos",
  OBA: "Obad",
  JON: "Jonah",
  MIC: "Mic",
  NAM: "Nah",
  HAB: "Hab",
  ZEP: "Zeph",
  HAG: "Hag",
  ZEC: "Zech",
  MAL: "Mal",
  MAT: "Matt",
  MRK: "Mark",
  LUK: "Luke",
  JHN: "John",
  ACT: "Acts",
  ROM: "Rom",
  "1CO": "1Cor",
  "2CO": "2Cor",
  GAL: "Gal",
  EPH: "Eph",
  PHP: "Phil",
  COL: "Col",
  "1TH": "1Thess",
  "2TH": "2Thess",
  "1TI": "1Tim",
  "2TI": "2Tim",
  TIT: "Titus",
  PHM: "Phlm",
  HEB: "Heb",
  JAS: "Jas",
  "1PE": "1Pet",
  "2PE": "2Pet",
  "1JN": "1John",
  "2JN": "2John",
  "3JN": "3John",
  JUD: "Jude",
  REV: "Rev",
};

export function importarRv1909(xml: string, libros: readonly Libro[]) {
  const recuentos = new Map<string, number[]>();
  const textos: VersiculoTexto[] = [];
  let libro = "";
  let capitulos: number[] = [];
  let osis: string | undefined;
  let texto = "";
  for (const evento of eventosXml(xml, "usfx", gramatica)) {
    if (evento.tipo === "texto") {
      if (osis) texto += evento.texto;
      continue;
    }
    if (evento.tipo === "cierra") continue;

    const {
      nombre,
      atributos: { id },
    } = evento;
    if (
      osis &&
      (nombre === "ve" || nombre === "v" || nombre === "c" || nombre === "book")
    ) {
      const textoOriginal = texto.trim();
      if (!textoOriginal) throw new Error(`Versículo USFX vacío: ${osis}.`);
      textos.push({ osis, textoOriginal });
      osis = undefined;
      texto = "";
    }

    if (nombre === "book") {
      libro = librosUsfx[id];
      if (!libro || recuentos.has(libro))
        throw new Error(`Libro USFX desconocido o repetido: ${id}.`);
      capitulos = [];
      recuentos.set(libro, capitulos);
    } else if (nombre === "c") {
      if (id !== String(capitulos.length + 1))
        throw new Error(`Capítulo USFX fuera de secuencia: ${libro}.${id}.`);
      capitulos.push(0);
    } else if (nombre === "v") {
      const indice = capitulos.length - 1;
      if (id !== String(capitulos[indice] + 1))
        throw new Error(
          `Versículo USFX fuera de secuencia: ${libro}.${capitulos.length}.${id}.`,
        );
      capitulos[indice]++;
      if (libro === "Gen" && capitulos.length <= 5)
        osis = `Gen.${capitulos.length}.${id}`;
    }
  }

  let totalCapitulos = 0;
  let totalVersiculos = 0;
  const versificacion: Record<string, number[]> = {};
  for (const { osis: clave, capitulos: esperados } of libros) {
    const capitulosLibro = recuentos.get(clave);
    if (capitulosLibro?.length !== esperados || capitulosLibro.includes(0))
      throw new Error(
        `El USFX y libros.json discrepan en los capítulos de ${clave}.`,
      );
    versificacion[clave] = capitulosLibro;
    totalCapitulos += capitulosLibro.length;
    totalVersiculos += capitulosLibro.reduce(
      (total, cantidad) => total + cantidad,
      0,
    );
  }
  if (
    recuentos.size !== 66 ||
    totalCapitulos !== 1189 ||
    totalVersiculos !== 31087 ||
    versificacion.Gen.slice(0, 5).join() !== "31,25,24,26,32" ||
    textos.length !== 138
  )
    throw new Error("Los recuentos del USFX difieren de INV-001 §3.6.");
  return { versificacion, textos };
}
