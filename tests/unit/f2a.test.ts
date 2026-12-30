import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { cargarParches, importar } from "../../scripts/importar/importacion.ts";
import { aplicarParches, importarOshb } from "../../scripts/importar/oshb.ts";
import { eventosXml } from "../../scripts/importar/xml.ts";
import {
  esquemaInterlineal,
  idLemaLexico,
} from "../../src/contratos/interlineal.ts";
import { esquemaLexico } from "../../src/contratos/lexico.ts";
import { esquemaParche } from "../../src/contratos/parches.ts";
import { esquemaEdicion, textoVisible } from "../../src/contratos/texto.ts";
import {
  leerArchivo,
  validarRepositorio,
} from "../../src/validacion/archivos.ts";
import { grafiasAntiguas } from "../../src/validacion/ortografia.ts";

const carpetaOshb = "data/original/oshb";
const carpetaRv = "data/ediciones/rv1909";
const edicion = esquemaEdicion.parse(leerArchivo(`${carpetaRv}/meta.json`));
const xmlOshb = readFileSync(`${carpetaOshb}/wlc/Gen.xml`, "utf8");
let corpus: ReturnType<typeof importar>;

beforeAll(() => {
  corpus = importar(".");
});

describe("OSHB de Gn 1–5 en memoria", () => {
  it("valida las 1.815 palabras y conserva lo escrito en el XML", () => {
    const testigos = importarOshb(xmlOshb);
    const signos = new Map<string, number>();
    let total = 0;
    for (const [osis, palabras] of corpus.hebreo) {
      expect(esquemaInterlineal.parse(palabras)).toEqual(palabras);
      const original = xmlOshb
        .split(`<verse osisID="${osis}">`)[1]
        .split("</verse>")[0]
        .replace(/<note\b[^>]*>[^]*?<\/note>/gu, "");
      const fuente = [
        ...original.matchAll(
          /<w\b([^>]*)>([^<]+)<\/w>((?:\s*<seg\b[^>]*>[^<]+<\/seg>)*)/gu,
        ),
      ];
      expect(palabras).toHaveLength(fuente.length);
      for (const [i, palabra] of palabras.entries()) {
        const [, atributos, superficie, marcas] = fuente[i];
        const testigo = testigos.get(osis)![i];
        expect(atributos).toContain(`id="${palabra.idOrigen}"`);
        expect(palabra.segmentos.map((s) => s.superficie).join("/")).toBe(
          superficie,
        );
        expect(
          palabra.segmentos
            .map((s) => ("codigoPrefijo" in s ? s.codigoPrefijo : s.lema))
            .filter(Boolean)
            .join("/"),
        ).toBe(/lemma="([^"]+)"/u.exec(atributos)![1]);
        expect(testigo.segmentos.map((s) => s.etiqueta.valor).join("/")).toBe(
          /morph="([^"]+)"/u.exec(atributos)![1],
        );
        const signosXml = [...marcas.matchAll(/>([^<]+)<\/seg>/gu)].map(
          ([, signo]) => signo,
        );
        expect(palabra.signos).toEqual(
          signosXml.filter((signo) => signo !== "־"),
        );
        expect(palabra.enlaceSiguiente).toBe(
          signosXml.includes("־")
            ? "maqaf"
            : i === palabras.length - 1
              ? "ninguno"
              : "espacio",
        );
        for (const signo of signosXml)
          signos.set(signo, (signos.get(signo) ?? 0) + 1);
      }
      total += palabras.length;
    }
    expect(total).toBe(1815);
    expect(Object.fromEntries(signos)).toEqual({
      "׃": 138,
      "־": 260,
      "׀": 13,
      פ: 12,
      ס: 10,
    });
    expect(corpus.hebreo.get("Gen.4.13")?.[5].superficie).toBe("עֲוֺנִ֖י");
  });

  it("aplica solamente los ocho parches aprobados al segundo segmento", () => {
    const datos = importarOshb(xmlOshb);
    const parches = cargarParches(".");
    const ids = parches.map(({ idOrigen }) => idOrigen).sort();
    expect(ids).toEqual(
      [
        "019Yh",
        "01PuA",
        "01K78",
        "01don",
        "01ctR",
        "01YJk",
        "01MnD",
        "01fZr",
      ].sort(),
    );
    for (const parche of parches) {
      const palabra = [...datos.values()]
        .flat()
        .find(({ idOrigen }) => idOrigen === parche.idOrigen)!;
      const segundaPersona = ["01YJk", "01MnD", "01fZr"].includes(
        parche.idOrigen,
      );
      expect(parche).toMatchObject({
        campo: "segmentos.1.etiqueta.valor",
        valorAnterior: segundaPersona ? "Sp2fs" : "Sp1cp",
        valorNuevo: segundaPersona ? "Sp2ms" : "Sp3ms",
      });
      palabra.segmentos[1].etiqueta.valor = parche.valorNuevo;
    }
    expect(corpus.hebreo).toEqual(datos);
  });

  it("rechaza rutas no permitidas, parches repetidos, vencidos y sin palabra", () => {
    const [parche] = cargarParches(".");
    const datos = importarOshb(xmlOshb);
    expect(
      esquemaParche.safeParse({ ...parche, campo: "segmentos.1.lema" }).success,
    ).toBe(false);
    expect(() => aplicarParches(datos, [parche, parche])).toThrow(/repetido/u);
    expect(() =>
      aplicarParches(datos, [{ ...parche, valorAnterior: parche.valorNuevo }]),
    ).toThrow(/vencido/u);
    expect(() =>
      aplicarParches(datos, [{ ...parche, idOrigen: "00ZZZ" }]),
    ).toThrow(/no encontrada/u);
  });

  it("detiene un elemento XML no previsto, incluso dentro de una nota", () => {
    expect(() =>
      importarOshb(
        xmlOshb.replace("<note n=", "<note><intruso /></note><note n="),
      ),
    ).toThrow(/<intruso>/u);
    expect(() => [
      ...eventosXml("<usfx><book><v /></book><intruso /></usfx>", "usfx", {
        usfx: ["book"],
        book: ["v"],
      }),
    ]).toThrow(/<intruso>/u);
  });

  it.each([
    [3, 24, 347, 545],
    [4, 26, 341, 501],
    [5, 32, 365, 505],
  ])(
    "cuenta las palabras y segmentos de Génesis %i",
    (capitulo, total, numPalabras, numSegmentos) => {
      const versiculos = [...corpus.hebreo].filter(([osis]) =>
        osis.startsWith(`Gen.${capitulo}.`),
      );
      const palabras = versiculos.flatMap(([, lista]) => lista);
      expect(versiculos).toHaveLength(total);
      expect(palabras).toHaveLength(numPalabras);
      expect(palabras.flatMap(({ segmentos }) => segmentos)).toHaveLength(
        numSegmentos,
      );
    },
  );

  it("conserva las dos grafías de Mehujael en Génesis 4:18", () => {
    const palabras = corpus.hebreo.get("Gen.4.18")!;
    expect(
      palabras
        .filter(({ segmentos }) =>
          segmentos.some((s) => "lema" in s && s.lema === "4232"),
        )
        .map(({ superficie }) => superficie),
    ).toEqual(["מְחֽוּיָאֵ֑ל", "וּמְחִיּיָאֵ֗ל"]);
  });

  it("resuelve los 354 lemas de Génesis 1–5", () => {
    const registrados = readdirSync("data/lexico").map((archivo) =>
      esquemaLexico.parse(leerArchivo(`data/lexico/${archivo}`)),
    );
    const anteriores = new Set<string>();
    const cuarto = new Set<string>();
    const quinto = new Set<string>();
    for (const [osis, palabras] of corpus.hebreo) {
      const lemas = osis.startsWith("Gen.5.")
        ? quinto
        : osis.startsWith("Gen.4.")
          ? cuarto
          : anteriores;
      for (const { segmentos } of palabras) {
        for (const segmento of segmentos) {
          if ("lema" in segmento && segmento.lema)
            lemas.add(idLemaLexico(segmento.lema));
        }
      }
    }
    expect(anteriores.size).toBe(254);
    expect(cuarto.size).toBe(141);
    expect(cuarto.difference(anteriores).size).toBe(73);
    const hastaCuarto = anteriores.union(cuarto);
    expect(hastaCuarto.size).toBe(327);
    expect(quinto.size).toBe(69);
    expect(quinto.difference(hastaCuarto).size).toBe(27);
    const lemas = hastaCuarto.union(quinto);
    expect(lemas.size).toBe(354);
    expect(registrados).toHaveLength(lemas.size);
    expect(new Set(registrados.map(({ lema }) => lema))).toEqual(lemas);
  });
});

describe("RV1909 y versificación USFX", () => {
  it("cuenta la edición y los versículos del corte", () => {
    const libros = Object.values(corpus.versificacion);
    const capitulos = libros.flat();
    expect(libros).toHaveLength(66);
    expect(capitulos).toHaveLength(1189);
    expect(capitulos.reduce((total, n) => total + n, 0)).toBe(31087);
    expect(corpus.versificacion.Gen.slice(0, 5)).toEqual([31, 25, 24, 26, 32]);
    expect(corpus.textos).toHaveLength(138);
  });

  it("aplica 159 cambios en 95 versículos y preserva los demás caracteres", () => {
    const palabras = /[\p{L}\p{M}\p{N}]+/gu;
    const cambiosCriar: Record<string, number> = {};
    let total = 0;
    let versiculos = 0;
    for (const versiculo of corpus.textos) {
      const original = versiculo.textoOriginal;
      const visible = textoVisible(versiculo, edicion.politicaOrtografica);
      const antes = original.match(palabras)!;
      const despues = visible.match(palabras)!;
      expect(antes.length).toBe(despues.length);
      expect(original.split(palabras)).toEqual(visible.split(palabras));
      expect(grafiasAntiguas(visible)).toEqual([]);
      const cambios = antes.filter((palabra, i) => palabra !== despues[i]);
      if (cambios.length) versiculos++;
      total += cambios.length;
      const criar = cambios.filter((palabra) =>
        /^cri(?:ó|ados?)$/u.test(palabra),
      );
      if (criar.length) cambiosCriar[versiculo.osis] = criar.length;
    }
    expect(total).toBe(159);
    expect(versiculos).toBe(95);
    expect(cambiosCriar).toEqual({
      "Gen.1.1": 1,
      "Gen.1.21": 1,
      "Gen.1.27": 3,
      "Gen.2.3": 1,
      "Gen.2.4": 1,
      "Gen.5.1": 1,
      "Gen.5.2": 2,
    });
  });

  it.each([
    ["Gen.1.1", "En el principio creó"],
    ["Gen.2.1", "fueron acabados"],
    ["Gen.3.1", "Empero la serpiente"],
    ["Gen.4.1", "conoció Adam"],
    ["Gen.5.1", "Este es el libro"],
    ["Gen.2.5", "porque aún no había"],
    ["Gen.2.14", "el Éufrates."],
    ["Gen.4.20", "crían ganados."],
    ["Gen.4.23", "oíd mi voz;"],
  ])("conserva el caso contextual de %s", (osis, esperado) => {
    const versiculo = corpus.textos.find((texto) => texto.osis === osis)!;
    expect(textoVisible(versiculo, edicion.politicaOrtografica)).toContain(
      esperado,
    );
  });

  it("detecta grafías antiguas en el texto visible con excepciones modernas", () => {
    expect(
      grafiasAntiguas("á é ó ú fué vió dió EN éste sacólo sustituído"),
    ).toEqual([
      "á",
      "é",
      "ó",
      "ú",
      "fué",
      "vió",
      "dió",
      "EN",
      "éste",
      "sacólo",
      "sustituído",
    ]);
    expect(
      grafiasAntiguas(
        "cómo dónde idónea crían oíd aún Éufrates Gihón reímos sé más A oid aun Eufrates",
      ),
    ).toEqual([]);
    const archivo = resolve(carpetaRv, "texto", "Gen.1.1.json");
    expect(
      validarRepositorio(
        ".",
        {},
        {
          archivo,
          dato: { osis: "Gen.1.1", textoOriginal: "FUÉ éste." },
        },
      ),
    ).toContainEqual(
      expect.objectContaining({ campo: "textoVisible", regla: "CT-04" }),
    );
  });
});
