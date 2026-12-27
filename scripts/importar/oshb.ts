import {
  esquemaInterlineal,
  type Palabra,
  type Segmento,
} from "../../src/contratos/interlineal.ts";
import { aplicarParche, type Parche } from "../../src/contratos/parches.ts";
import { eventosXml, type Gramatica } from "./xml.ts";

const gramatica: Gramatica = {
  osis: ["osisText"],
  osisText: ["header", "div"],
  header: ["revisionDesc", "work", "workPrefix"],
  revisionDesc: ["date", "p"],
  work: [
    "title",
    "contributor",
    "date",
    "identifier",
    "rights",
    "refSystem",
    "description",
    "creator",
    "publisher",
    "source",
  ],
  div: ["chapter"],
  chapter: ["verse"],
  verse: ["w", "seg", "note"],
  note: ["rdg", "catchWord"],
  rdg: ["w"],
};

function crearPalabra(
  atributos: Record<string, string>,
  texto: string,
  osis: string,
  posicion: number,
): Palabra {
  const { id: idOrigen, lemma, morph } = atributos;
  if (!idOrigen || !lemma || !morph)
    throw new Error(`Palabra OSHB incompleta en ${osis}.`);
  const superficies = texto.split("/");
  const etiquetas = morph.split("/");
  const lemas = lemma.split("/");
  if (
    superficies.length !== etiquetas.length ||
    lemas.length > superficies.length
  )
    throw new Error(`Segmentos OSHB incompatibles en ${idOrigen}.`);

  const segmentos = superficies.map((superficie, indice): Segmento => {
    const lema = lemas[indice];
    const valor = etiquetas[indice];
    const datos = {
      procedencia: { idPalabra: idOrigen, indice },
      superficie,
      etiqueta: { sistema: "oshb", valor } as const,
    };
    const origen = { superficie: "importado", etiqueta: "importado" } as const;
    if (/^(?:[HA])?S/u.test(valor)) {
      return {
        ...datos,
        origen: lema === undefined ? origen : { ...origen, lema: "importado" },
        clase: "sufijo",
        ...(lema === undefined ? {} : { lema }),
      };
    }
    if (/^[a-z]$/u.test(lema ?? "")) {
      return {
        ...datos,
        origen: { ...origen, codigoPrefijo: "importado" },
        clase: "prefijo",
        codigoPrefijo: lema,
      };
    }
    return {
      ...datos,
      origen: { ...origen, lema: "importado" },
      clase: "base",
      lema,
    };
  });
  return {
    id: `${osis}.${posicion}`,
    idOrigen,
    osis,
    posicion,
    superficie: superficies.join(""),
    enlaceSiguiente: "espacio",
    signos: [],
    segmentos,
  };
}

const signos: Record<string, Palabra["signos"][number] | "־"> = {
  "x-maqqef": "־",
  "x-paseq": "׀",
  "x-sof-pasuq": "׃",
  "x-pe": "פ",
  "x-samekh": "ס",
};

export function importarOshb(xml: string) {
  const versiculos = new Map<string, Palabra[]>();
  let osis: string | undefined;
  let palabras: Palabra[] = [];
  let nota = false;
  let elemento:
    { atributos: Record<string, string>; texto: string } | undefined;
  for (const evento of eventosXml(xml, "osis", gramatica)) {
    if (evento.tipo === "abre" && evento.nombre === "verse") {
      osis = /^Gen\.[1-5]\.[1-9]\d*$/u.test(evento.atributos.osisID)
        ? evento.atributos.osisID
        : undefined;
      palabras = [];
    }
    if (!osis) continue;
    if (evento.tipo !== "texto" && evento.nombre === "note")
      nota = evento.tipo === "abre";
    if (nota) continue;
    if (evento.tipo === "texto") {
      if (elemento) elemento.texto += evento.texto;
      else if (evento.texto.trim())
        throw new Error(`Texto OSHB suelto en ${osis}.`);
    } else if (
      evento.tipo === "abre" &&
      (evento.nombre === "w" || evento.nombre === "seg")
    ) {
      elemento = { atributos: evento.atributos, texto: "" };
    } else if (evento.tipo === "cierra" && elemento) {
      const { atributos, texto } = elemento;
      elemento = undefined;
      if (evento.nombre === "w") {
        palabras.push(
          crearPalabra(atributos, texto, osis, palabras.length + 1),
        );
      } else {
        const anterior = palabras.at(-1);
        const signo = signos[atributos.type];
        if (
          !anterior ||
          signo !== texto ||
          anterior.enlaceSiguiente === "maqaf"
        )
          throw new Error(
            `Signo OSHB inesperado en ${osis}: ${atributos.type} ${texto}.`,
          );
        if (signo === "־") anterior.enlaceSiguiente = "maqaf";
        else anterior.signos.push(signo);
      }
    } else if (evento.tipo === "cierra" && evento.nombre === "verse") {
      const ultima = palabras.at(-1);
      if (!ultima || ultima.enlaceSiguiente === "maqaf" || versiculos.has(osis))
        throw new Error(`Versículo OSHB inválido: ${osis}.`);
      ultima.enlaceSiguiente = "ninguno";
      esquemaInterlineal.parse(palabras);
      versiculos.set(osis, palabras);
      osis = undefined;
    }
  }
  return versiculos;
}

export function aplicarParches(
  versiculos: ReadonlyMap<string, Palabra[]>,
  parches: readonly Parche[],
) {
  const palabras = new Map<string, Palabra>();
  for (const versiculo of versiculos.values()) {
    for (const palabra of versiculo) {
      if (palabras.has(palabra.idOrigen))
        throw new Error(`ID OSHB repetido: ${palabra.idOrigen}.`);
      palabras.set(palabra.idOrigen, palabra);
    }
  }
  const destinos = new Set<string>();
  // Resolver todo el lote antes de modificarlo.
  const cambios = parches.map((parche) => {
    const clave = `${parche.idOrigen}.${parche.campo}`;
    if (destinos.has(clave)) throw new Error(`Parche OSHB repetido: ${clave}.`);
    destinos.add(clave);
    const palabra = palabras.get(parche.idOrigen);
    if (!palabra)
      throw new Error(`Palabra OSHB no encontrada para el parche: ${clave}.`);
    const etiqueta =
      palabra.segmentos[Number(parche.campo.split(".")[1])]?.etiqueta;
    const valor = aplicarParche(parche, etiqueta?.valor);
    if (!etiqueta) throw new Error(`Segmento OSHB no encontrado: ${clave}.`);
    return { etiqueta, valor };
  });
  for (const { etiqueta, valor } of cambios) etiqueta.valor = valor;
}
