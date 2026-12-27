import type { Palabra } from "../../contratos/interlineal.ts";

const consonantes = new Map(
  [..."אבגדהוזחטיכךלמםנןסעפףצץקרשת"].map((letra, i) => [
    letra,
    [..."ʾbgdhwzḥṭykklmmnnsʿppṣṣqršt"][i],
  ]),
);
const vocales = new Map(
  [..."ְֱֲֳִֵֶַָׇֹֺֻ"].map((marca, i) => [marca, [..."əĕăŏiēeaāōōuo"][i]]),
);
const excepciones = new Map([
  [
    "01zCS",
    { texto: "wənāhār", motivo: "Grafía singular de Gn 2:10 (INV-001 §2.6)." },
  ],
  [
    "01P5E",
    {
      texto: "ûməḥiyyāʾēl",
      motivo: "Grafía singular de Gn 4:18 (INV-001 §2.6).",
    },
  ],
]);

interface Letra {
  base: string;
  marcas: string;
  segmento: number;
  consonante: string;
  vocal: string;
}

function leerLetras(palabra: Palabra): Letra[] {
  const letras: Letra[] = [];
  for (const [segmento, dato] of palabra.segmentos.entries()) {
    for (const signo of dato.superficie) {
      const consonante = consonantes.get(signo);
      if (consonante) {
        letras.push({
          base: signo,
          marcas: "",
          segmento,
          consonante,
          vocal: "",
        });
        continue;
      }
      const letra = letras.at(-1);
      if (
        !letra ||
        letra.segmento !== segmento ||
        !/[\u0591-\u05bd\u05c1\u05c2\u05c7]/u.test(signo)
      )
        throw new Error(
          `${palabra.idOrigen}: marca no prevista U+${signo.codePointAt(0)?.toString(16).toUpperCase().padStart(4, "0")}.`,
        );
      letra.marcas += signo;
    }
  }
  for (const letra of letras) {
    if (letra.base === "ש" && letra.marcas.includes("ׂ")) letra.consonante = "ś";
    letra.vocal = [...letra.marcas]
      .map((marca) => vocales.get(marca) ?? "")
      .join("");
  }
  return letras;
}

function aplicarMater(letras: Letra[]) {
  for (const [i, letra] of letras.entries()) {
    const anterior = letras[i - 1];
    if (
      letra.base === "ו" &&
      !letra.vocal &&
      letra.marcas.includes("ּ") &&
      (!anterior || !anterior.vocal || anterior.vocal === "ə")
    ) {
      letra.consonante = "";
      letra.vocal = "û";
    } else if (
      letra.base === "ו" &&
      letra.vocal === "ō" &&
      !letra.marcas.includes("ֺ") &&
      (!anterior || !anterior.vocal || anterior.vocal === "ə")
    ) {
      letra.consonante = "";
      letra.vocal = "ô";
    } else if (
      letra.base === "י" &&
      !letra.vocal &&
      anterior &&
      /[iēe]/u.test(anterior.vocal)
    ) {
      letra.consonante = "";
      anterior.vocal = anterior.vocal === "i" ? "î" : "ê";
    }
  }
  const ultima = letras.at(-1);
  const penultima = letras.at(-2);
  if (
    ultima?.base === "ה" &&
    !ultima.vocal &&
    !ultima.marcas.includes("ּ") &&
    penultima?.vocal === "ā"
  ) {
    penultima.vocal = "â";
    ultima.consonante = "";
  }
}

function esBegadkefat(letra: Letra) {
  return "בגדככךפףת".includes(letra.base);
}

function duplica(letra: Letra, anterior: Letra | undefined) {
  return (
    Boolean(anterior) &&
    letra.marcas.includes("ּ") &&
    letra.base !== "ה" &&
    (!esBegadkefat(letra) ||
      Boolean(anterior?.vocal && !anterior.marcas.includes("ְ")))
  );
}

function aplicarVocales(letras: Letra[], palabra: Palabra) {
  const perfecto = palabra.segmentos.some(({ etiqueta }) =>
    /^H?V.p3/u.test(etiqueta.valor),
  );
  const acento = letras.findLastIndex(({ marcas }) =>
    /[\u0591-\u05af]/u.test(marcas),
  );
  for (const [i, letra] of letras.entries()) {
    const anterior = letras[i - 1];
    const siguiente = letras[i + 1];
    const segmento = palabra.segmentos[letra.segmento];
    const prefijo = segmento.clase === "prefijo";
    // En qamets ante shewa, el perfecto de tercera persona conserva ā.
    if (
      letra.vocal === "ā" &&
      !prefijo &&
      !letra.marcas.includes("ֽ") &&
      ((siguiente?.vocal === "ə" &&
        !perfecto &&
        letra.base !== "י" &&
        acento !== i) ||
        (siguiente &&
          siguiente.base !== "א" &&
          i === letras.length - 2 &&
          !siguiente.vocal &&
          (palabra.enlaceSiguiente === "maqaf" || (acento >= 0 && acento < i))))
    ) {
      letra.vocal = "o";
    }
    if (letra.vocal !== "ə") continue;
    const etiquetaAnterior =
      anterior && palabra.segmentos[anterior.segmento].etiqueta.valor;
    const trasArticulo =
      etiquetaAnterior && /^H?(?:Td|Rd)$/u.test(etiquetaAnterior);
    const trasWaw =
      anterior?.base === "ו" &&
      anterior.segmento !== letra.segmento &&
      /[aû]/u.test(anterior.vocal);
    const portadora =
      anterior &&
      !anterior.vocal &&
      (!anterior.consonante || anterior.base === "א")
        ? letras[i - 2]
        : anterior;
    const trasLarga =
      portadora &&
      /[āēōîêôû]/u.test(portadora.vocal) &&
      !(
        portadora.vocal === "ē" &&
        portadora.segmento !== letra.segmento &&
        /^H?R$/u.test(etiquetaAnterior)
      );
    // El yod de un diptongo nominal cierra la sílaba.
    const diptongo =
      letra.base === "י" &&
      anterior?.vocal === "ā" &&
      /^H?N/u.test(segmento.etiqueta.valor);
    const anteDageshSuave =
      siguiente &&
      esBegadkefat(siguiente) &&
      siguiente.marcas.includes("ּ") &&
      i > 0;
    if (
      !siguiente ||
      diptongo ||
      anteDageshSuave ||
      !(
        i === 0 ||
        duplica(letra, anterior) ||
        (anterior?.marcas.includes("ְ") && !anterior.vocal) ||
        trasLarga ||
        trasArticulo ||
        trasWaw ||
        siguiente.base === letra.base
      )
    ) {
      letra.vocal = "";
    }
  }
}

export function transliterarPalabra(palabra: Palabra): string {
  const letras = leerLetras(palabra);
  const excepcion = excepciones.get(palabra.idOrigen);
  if (excepcion) return excepcion.texto;
  const divino = palabra.segmentos.findIndex(
    (dato) => dato.clase === "base" && /^(?:3068|3069)$/u.test(dato.lema),
  );
  aplicarMater(letras);
  aplicarVocales(letras, palabra);
  const texto = letras
    .map((letra, i) => {
      const { base, consonante, vocal, segmento } = letra;
      if (segmento === divino) return "";
      const anterior = letras[i - 1];
      const geminada = duplica(letra, anterior);
      if (i === letras.length - 1 && vocal === "a" && /[חהע]/u.test(base))
        return vocal + consonante;
      return (geminada ? consonante : "") + consonante + vocal;
    })
    .join("");
  return (divino === -1 ? texto : texto ? `${texto}-YHWH` : "YHWH").normalize(
    "NFC",
  );
}

export function transliterarVersiculo(palabras: readonly Palabra[]): string {
  return palabras
    .map(
      (palabra, i) =>
        (i === 0
          ? ""
          : palabras[i - 1].enlaceSiguiente === "maqaf"
            ? "-"
            : " ") + transliterarPalabra(palabra),
    )
    .join("");
}
