import { describe, expect, it } from "vitest";
import { importar } from "../../scripts/importar/importacion.ts";
import { esquemaGlosas } from "../../src/contratos/glosas.ts";
import {
  analizarPalabra,
  analizarSegmento,
} from "../../src/dominio/derivacion/morfologia.ts";
import {
  transliterarPalabra,
  transliterarVersiculo,
} from "../../src/dominio/derivacion/transliteracion.ts";
import {
  leerArchivo,
  validarRepositorio,
} from "../../src/validacion/archivos.ts";
import glosas from "../../content/glosas/Gen.1.3.json";
import morfologia from "../fixtures/f2b/morfologia.json";
import transliteracion from "../fixtures/f2b/transliteracion.json";

const { hebreo } = importar(".");
const palabras = [...hebreo.values()].flat();

describe("F2b · transliteración", () => {
  it("regenera la referencia de las 1.815 palabras en 138 versículos", () => {
    expect(palabras).toHaveLength(1815);
    expect(hebreo.size).toBe(138);
    expect(
      Object.fromEntries(
        [...hebreo].map(([osis, palabras]) => [
          osis,
          transliterarVersiculo(palabras),
        ]),
      ),
    ).toEqual(transliteracion);
  });

  it.each([
    ["01jNE", "wəḥaytô"],
    ["01k1L", "bidgat"],
    ["01Rvc", "yihyeh"],
    ["01c6V", "ləʾoklâ"],
    ["01hDf", "ʾăkolkā"],
    ["01xY3", "lô"],
    ["0162T", "wayəbiʾehā"],
    ["01xjb", "ûmēḥelbēhen"],
    ["01nk3", "wayyāqom"],
    ["01Lz7", "ʿăwōnî"],
    ["01VuH", "ûləyāmîm"],
    ["01zCS", "wənāhār"],
    ["01P5E", "ûməḥiyyāʾēl"],
    ["01cdc", "ʾākāltā"],
    ["01GMz", "luqqāḥtā"],
    ["01MVU", "šətê"],
    ["01RZe", "šətêm"],
    ["01Vez", "šətayim"],
    ["0164X", "šətayim"],
    ["01xoW", "šətayim"],
    ["01Fr5", "šətayim"],
    ["01re5", "ḥayyêkā"],
    ["01Eyi", "ḥayyêkā"],
    ["016R1", "ʾappêkā"],
    ["01usA", "pānêkā"],
    ["012Dp", "wəʾēlêkā"],
    ["01nM3", "ûmippānêkā"],
    ["01Bx7", "hallāylâ"],
    ["01pDQ", "yālədâ"],
  ])("deriva %s como %s", (idOrigen, esperado) => {
    expect(
      transliterarPalabra(palabras.find((p) => p.idOrigen === idOrigen)!),
    ).toBe(esperado);
  });

  it("usa YHWH por lema y conserva el prefijo", () => {
    expect(transliterarVersiculo(hebreo.get("Gen.2.4")!)).toContain(" YHWH ");
    expect(transliterarVersiculo(hebreo.get("Gen.4.3")!)).toMatch(/ la-YHWH$/u);
    const palabra = structuredClone(hebreo.get("Gen.4.3")!.at(-1)!);
    const base = palabra.segmentos.at(-1)!;
    if (base.clase !== "base") throw new Error("Se esperaba el nombre divino.");
    base.lema = "3069";
    expect(transliterarPalabra(palabra)).toBe("la-YHWH");
  });

  it("rechaza una marca no prevista incluso en las excepciones", () => {
    const palabra = structuredClone(
      palabras.find((p) => p.idOrigen === "01zCS")!,
    );
    palabra.segmentos[0].superficie += "\u05c4";
    expect(() => transliterarPalabra(palabra)).toThrow(/U\+05C4/u);
  });
});

describe("F2b · análisis", () => {
  it.each([
    ["Sp3ms", "sufijo pronominal, 3.ª m. sg."],
    ["Pp1cs", "pronombre personal, 1.ª sg."],
    ["Vqp1cs", "verbo Qal perfecto, 1.ª sg."],
    ["Pdxcp", "pronombre demostrativo plural"],
  ])("formatea los rasgos de %s", (etiqueta, esperado) => {
    expect(analizarSegmento(etiqueta)).toBe(esperado);
  });

  it("regenera las 134 etiquetas de segmento a partir del corpus parcheado", () => {
    const analisis = new Map<string, string>();
    for (const palabra of palabras) {
      for (const segmento of palabra.segmentos) {
        const valor = segmento.etiqueta.valor.replace(/^H/u, "");
        analisis.set(
          valor,
          analizarPalabra({ ...palabra, segmentos: [segmento] }),
        );
      }
    }
    expect(analisis.size).toBe(134);
    expect(Object.fromEntries(analisis)).toEqual(morfologia);
  });

  it.each([
    ["HR/Ncfsa", "Preposición + sustantivo femenino singular"],
    ["HVqp3ms", "Verbo Qal perfecto, 3.ª m. sg."],
    ["HTo", "Partícula de objeto directo"],
    ["HTd/Ncbsa", "Artículo + sustantivo singular"],
    [
      "HC/Vqw3ms",
      "Conjunción (waw consecutiva) + verbo Qal wayyiqtol, 3.ª m. sg.",
    ],
    ["HVqj3ms", "Verbo Qal yusivo, 3.ª m. sg."],
    ["HNcbpc", "Sustantivo plural constructo"],
    ["HVprfsa", "Verbo Piel participio activo, f. sg."],
    ["HRd/Ncbsa", "Preposición con artículo + sustantivo singular"],
    ["HAcmsa", "Numeral cardinal masculino singular"],
    ["HVNi3ms", "Verbo Nifal imperfecto, 3.ª m. sg."],
    ["HVHi3ms", "Verbo Hofal imperfecto, 3.ª m. sg."],
    ["HVhi3fs", "Verbo Hifil imperfecto, 3.ª f. sg."],
  ])("lee %s", (etiqueta, esperado) => {
    const palabra = palabras.find(
      (p) => p.segmentos.map((s) => s.etiqueta.valor).join("/") === etiqueta,
    );
    expect(analizarPalabra(palabra!)).toBe(esperado);
  });
});

describe("F2b · glosas y validar", () => {
  it("exige sentido y exclusión mutua para la flexión", () => {
    const traduccion = glosas.glosas[1];
    for (const cambio of [
      { sentido: undefined },
      { desvio: { motivo: "Alternativa" } },
    ]) {
      expect(
        esquemaGlosas.safeParse({
          ...glosas,
          glosas: [{ ...traduccion, ...cambio }],
        }).success,
      ).toBe(false);
    }
  });

  it("exige cobertura aun en borrador", () => {
    const archivo = new URL(
      "../../content/glosas/Gen.1.3.json",
      import.meta.url,
    ).pathname;
    expect(
      validarRepositorio(
        ".",
        { exigirCorteF2b: true },
        {
          archivo,
          dato: { ...glosas, glosas: glosas.glosas.slice(1) },
        },
      ),
    ).toContainEqual(
      expect.objectContaining({ regla: "CT-08", campo: "glosas" }),
    );
  });

  it.each(["Gen.1.31", "Gen.2.25", "Gen.3.24", "Gen.4.26", "Gen.5.32"])(
    "exige las glosas de %s",
    (osis) => {
      const archivo = new URL(
        `../../content/glosas/${osis}.json`,
        import.meta.url,
      ).pathname;
      const sin = { archivo, dato: { ...glosas, osis: "Gen.1.30" } };
      expect(
        validarRepositorio(".", { exigirCorteF2b: true }, sin),
      ).toContainEqual(
        expect.objectContaining({
          regla: "CT-08",
          archivo: expect.stringMatching(`${osis}.json$`) as string,
          correccion: expect.stringContaining("todos los segmentos") as string,
        }),
      );
    },
  );

  it("mantiene glosas idénticas para las fórmulas repetidas de Gn 5", () => {
    // Solo para la comparación: se ignoran teamim y meteg, no las vocales.
    // El identificador léxico también distingue homónimos como 120 y 121.
    const forma = (s: string) =>
      s.replace(/[\u0591-\u05af\u05bd]/gu, "").normalize("NFC");
    const porPalabra = new Map<string, string[]>();
    const porBase = new Map<string, string>();
    let repeticionesPalabra = 0;
    let repeticionesBase = 0;
    for (const [osis, lista] of hebreo) {
      if (!osis.startsWith("Gen.5.")) continue;
      const pieza = esquemaGlosas.parse(
        leerArchivo(`content/glosas/${osis}.json`),
      );
      const glosasPorAncla = new Map(
        pieza.glosas.map((g) => [`${g.idPalabra}:${g.indice}`, g]),
      );
      expect(
        pieza.glosas.map(({ idPalabra, indice }) => [idPalabra, indice]),
      ).toEqual(
        lista.flatMap(({ segmentos }) =>
          segmentos.map(({ procedencia: { idPalabra, indice } }) => [
            idPalabra,
            indice,
          ]),
        ),
      );
      for (const palabra of lista) {
        const rasgos = palabra.segmentos.map((s) => [
          forma(s.superficie),
          s.etiqueta.valor.replace(/^H/u, ""),
          s.clase,
          "lema" in s ? s.lema : "codigoPrefijo" in s ? s.codigoPrefijo : null,
        ]);
        const textos = palabra.segmentos.map((s, i) => {
          const texto = glosasPorAncla.get(`${palabra.idOrigen}:${i}`)!.texto;
          if (s.clase === "base") {
            const clave = JSON.stringify(rasgos[i]);
            const anterior = porBase.get(clave);
            if (anterior !== undefined) {
              expect(texto, `${osis}, ${s.lema}`).toBe(anterior);
              repeticionesBase++;
            } else porBase.set(clave, texto);
          }
          return texto;
        });
        const clave = JSON.stringify(rasgos);
        const anterior = porPalabra.get(clave);
        if (anterior !== undefined) {
          expect(textos, `${osis}, ${palabra.superficie}`).toEqual(anterior);
          repeticionesPalabra++;
        } else porPalabra.set(clave, textos);
      }
    }
    expect(repeticionesPalabra).toBe(265);
    expect(repeticionesBase).toBe(273);
  });

  it("falla ante un código morfológico sin entrada", () => {
    const archivo = new URL(
      "../../data/original/oshb/normalizado/Gen.1.3.json",
      import.meta.url,
    ).pathname;
    const palabras = structuredClone(hebreo.get("Gen.1.3")!);
    palabras[0].segmentos[1].etiqueta.valor = "Vzw3ms";
    expect(
      validarRepositorio(".", {}, { archivo, dato: palabras }),
    ).toContainEqual(expect.objectContaining({ regla: "CA-03" }));
  });
});
