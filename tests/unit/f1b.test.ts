import { borrador, restablecerBorradores } from "../fixtures/copiar-sitio.ts";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { z } from "astro/zod";
import { esquemaComentario } from "../../src/contratos/comentario.ts";
import { esquemaGlosas } from "../../src/contratos/glosas.ts";
import {
  esquemaInterlineal,
  esquemaPalabra,
  esquemaSegmento,
  tokensGraficos,
} from "../../src/contratos/interlineal.ts";
import { esquemaLexico } from "../../src/contratos/lexico.ts";
import { aplicarParche, esquemaParche } from "../../src/contratos/parches.ts";
import { esquemaReferencia } from "../../src/contratos/referencias.ts";
import {
  esquemaEdicion,
  esquemaVersiculoTexto,
  textoVisible,
} from "../../src/contratos/texto.ts";
import { esPublicable } from "../../src/dominio/publicacion.ts";
import {
  leerArchivo,
  validarRepositorio,
} from "../../src/validacion/archivos.ts";
import { TABLA_PRESENTACIONES } from "../../src/validacion/presentaciones.ts";
import { validarComentario } from "../../src/validacion/reglas.ts";
import { contexto, revisada } from "../fixtures/f1a/datos.ts";

const ruta = "tests/fixtures/f1b";
const edicion = esquemaEdicion.parse(
  leerArchivo("data/ediciones/rv1909/meta.json"),
);
const interlineal = (osis: string) =>
  esquemaInterlineal.parse(
    leerArchivo(`data/original/oshb/normalizado/${osis}.json`),
  );
const glosas = (osis: string) => ({
  ...esquemaGlosas.parse(leerArchivo(`content/glosas/${osis}.json`)),
  ...borrador,
});
const palabrasOshb = z
  .array(esquemaPalabra)
  .parse(leerArchivo(`${ruta}/palabras-oshb.json`));

describe("CT-04", () => {
  it.each([
    [
      "Gen.1.1",
      "EN el principio crió Dios los cielos y la tierra.",
      "En el principio creó Dios los cielos y la tierra.",
    ],
    [
      "Gen.1.3",
      "Y dijo Dios: Sea la luz: y fué la luz.",
      "Y dijo Dios: Sea la luz: y fue la luz.",
    ],
  ])(
    "conserva el original y deriva el texto visible de %s",
    (osis, original, visible) => {
      const versiculo = esquemaVersiculoTexto.parse(
        leerArchivo(`data/ediciones/rv1909/texto/${osis}.json`),
      );
      expect(versiculo.textoOriginal).toBe(original);
      expect(textoVisible(versiculo, edicion.politicaOrtografica)).toBe(
        visible,
      );
      expect(versiculo.textoOriginal).toBe(original);
      expect(
        esquemaVersiculoTexto.safeParse({ ...versiculo, textoOriginal: "" })
          .success,
      ).toBe(false);
    },
  );

  it("aplica cambios contextuales a palabras completas, en una sola pasada", () => {
    const politica = edicion.politicaOrtografica;
    const versiculo = esquemaVersiculoTexto.parse(
      leerArchivo("data/ediciones/rv1909/texto/Gen.2.5.json"),
    );
    expect(textoVisible(versiculo, politica)).toBe(
      versiculo.textoOriginal.replace("porque aun ", "porque aún "),
    );
    expect(textoVisible({ ...versiculo, osis: "Gen.2.6" }, politica)).toBe(
      versiculo.textoOriginal,
    );
    expect(
      textoVisible(
        { osis: "Gen.2.5", textoOriginal: "aun, aunque, Adam, fué." },
        [...politica, { antes: "fue", despues: "dio", tipo: "ortografia" }],
      ),
    ).toBe("aún, aunque, Adam, fue.");
  });

  it.each([
    { antes: "aun", despues: "otro", tipo: "ortografia" },
    {
      antes: "aun",
      despues: "otro",
      tipo: "ortografia",
      versiculos: ["Gen.2.5"],
    },
    { antes: "cielos", despues: "cielos", tipo: "palabra" },
    { antes: "cielos", despues: "cielo", tipo: "edicion" },
    { antes: "crió", despues: "creo", tipo: "palabra", versiculos: [] },
    { antes: "crió", despues: "creo", tipo: "palabra", versiculos: ["Gen.1"] },
  ])("rechaza un cambio inválido o ambiguo: %j", (cambio) => {
    expect(
      esquemaEdicion.safeParse({
        ...edicion,
        politicaOrtografica: [...edicion.politicaOrtografica, cambio],
      }).success,
    ).toBe(false);
  });
});

describe("CT-05 y RD-003", () => {
  const xml = readFileSync(`${ruta}/OSHB-Gen.xml`, "utf8");
  function testigo(id: string) {
    const w = [...xml.matchAll(/<w ([^>]+)>([^<]+)<\/w>/gu)].find(
      ([, atributos]) => atributos.includes(`id="${id}"`),
    )!;
    return {
      superficie: w[2],
      lemas: /lemma="([^"]+)"/u.exec(w[1])![1].split("/"),
      morfologia: /morph="([^"]+)"/u.exec(w[1])![1].split("/"),
    };
  }

  it.each(["Gen.1.1", "Gen.1.3"])(
    "reproduce cada palabra y cada fragmento de %s desde OSHB",
    (osis) => {
      const palabras = interlineal(osis);
      const original = xml
        .split(`<verse osisID="${osis}">`)[1]
        .split("</verse>")[0];
      const orden = [...original.matchAll(/\bid="([^"]+)"/gu)].map(
        ([, id]) => id,
      );
      expect(palabras.map(({ idOrigen }) => idOrigen)).toEqual(orden);
      for (const palabra of palabras) {
        const { superficie, lemas, morfologia } = testigo(palabra.idOrigen);
        expect(palabra.segmentos.map((s) => s.superficie).join("/")).toBe(
          superficie,
        );
        expect(palabra.superficie).toBe(superficie.replaceAll("/", ""));
        expect(palabra.segmentos.map((s) => s.etiqueta.valor)).toEqual(
          morfologia,
        );
        expect(
          palabra.segmentos.map((s) =>
            s.clase === "prefijo" ? s.codigoPrefijo : s.lema,
          ),
        ).toEqual(lemas);
      }
      const grafia = original
        .trim()
        .split(/\n\s*/u)
        .map((linea) => linea.replace(/<[^>]*>|\//gu, ""))
        .join(" ");
      expect(tokensGraficos(palabras).join(" ")).toBe(grafia);
      expect(palabras.at(-1)?.signos).toEqual(["\u05c3"]);
      expect(esPublicable(revisada(glosas(osis)), "produccion", palabras)).toBe(
        true,
      );
    },
  );

  it("acepta las raíces N, P y H y conserva las dos ocurrencias de 8423+", () => {
    const codigos = new Map([
      ["01LZD", "HVNi3ms"],
      ["01NLD", "VPw3mp"],
      ["01HUX", "HVHp3ms"],
    ]);
    for (const [id, etiqueta] of codigos) {
      const palabra = palabrasOshb.find(({ idOrigen }) => idOrigen === id)!;
      expect(palabra.segmentos.map((s) => s.etiqueta.valor)).toEqual(
        testigo(id).morfologia,
      );
      expect(palabra.segmentos.at(-1)?.etiqueta.valor).toBe(etiqueta);
      expect(palabra.superficie).toBe(
        testigo(id).superficie.replaceAll("/", ""),
      );
    }
    for (const id of ["01Nvj", "01x1x"]) {
      const palabra = palabrasOshb.find(({ idOrigen }) => idOrigen === id)!;
      const [segmento] = palabra.segmentos;
      expect(palabra.superficie).toBe(testigo(id).superficie);
      expect(testigo(id).lemas).toEqual(["8423+"]);
      expect(segmento).toMatchObject({ lema: "8423+" });
      expect(
        esquemaSegmento.safeParse({ ...segmento, clase: "sufijo" }).success,
      ).toBe(true);
      expect(
        esquemaSegmento.safeParse({ ...segmento, lema: "8423++" }).success,
      ).toBe(false);
    }
    const entrada = esquemaLexico.parse(leerArchivo(`${ruta}/lema-8423.json`));
    expect(entrada.lema).toBe("8423");
    expect(esquemaLexico.safeParse({ ...entrada, lema: "8423+" }).success).toBe(
      false,
    );
  });

  it.each([
    ["01NFp", ["\u05c3", "\u05e4"], "\u05c3"],
    ["01A76", ["\u05c3", "\u05e1"], "\u05c3"],
    ["01kfX", ["\u05c0"], "\u05c0"],
  ])(
    "conserva los signos OSHB de %s y proyecta solo los visibles",
    (id, signos, visible) => {
      const palabra = palabrasOshb.find(({ idOrigen }) => idOrigen === id)!;
      const fragmento = xml.split(`id="${id}"`)[1].split("<w ")[0];
      const contiguos = [
        ...fragmento.matchAll(/<seg [^>]+>([^<]+)<\/seg>/gu),
      ].map(([, signo]) => signo);
      expect(palabra.superficie).toBe(testigo(id).superficie);
      expect(contiguos).toEqual(signos);
      expect(palabra.signos).toEqual(contiguos);
      expect(tokensGraficos([palabra])).toEqual([palabra.superficie + visible]);
      expect(
        esquemaPalabra.safeParse({ ...palabra, signos: ["!"] }).success,
      ).toBe(false);
    },
  );

  it("conserva el código ampliado, el maqaf y los teamim", () => {
    const [, creo] = interlineal("Gen.1.1");
    expect(creo.segmentos[0]).toMatchObject({ lema: "1254 a" });
    expect(creo.superficie).toContain("\u05a3");
    expect(creo.superficie).not.toBe(creo.superficie.normalize("NFC"));
    const palabras = interlineal("Gen.1.3");
    expect(palabras[4].enlaceSiguiente).toBe("maqaf");
    expect(tokensGraficos(palabras)[4]).toBe(
      `${palabras[4].superficie}\u05be${palabras[5].superficie}\u05c3`,
    );
    palabras[5].enlaceSiguiente = "maqaf";
    expect(esquemaInterlineal.safeParse(palabras).success).toBe(false);
  });

  it("acepta una palabra sin base y un sufijo sin lema con datos del corpus", () => {
    const palabra = esquemaPalabra.parse(leerArchivo(`${ruta}/Gen.3.18.json`));
    const fuente = testigo(palabra.idOrigen);
    expect(
      palabra.segmentos.map(({ superficie }) => superficie).join("/"),
    ).toBe(fuente.superficie);
    expect(palabra.segmentos.map(({ etiqueta }) => etiqueta.valor)).toEqual(
      fuente.morfologia,
    );
    expect(palabra.segmentos).toMatchObject([
      { clase: "prefijo", codigoPrefijo: "l" },
      { clase: "sufijo" },
    ]);
    expect(palabra.segmentos[1]).not.toHaveProperty("lema");
    expect(
      esquemaPalabra.safeParse({
        ...palabra,
        segmentos: [
          { ...palabra.segmentos[0], lema: "1" },
          palabra.segmentos[1],
        ],
      }).success,
    ).toBe(false);
    expect(
      esquemaPalabra.safeParse({
        ...palabra,
        segmentos: [
          palabra.segmentos[0],
          { ...palabra.segmentos[1], lema: "1" },
        ],
      }).success,
    ).toBe(false);
  });

  it("preserva U+05BA en los bytes de Gn 4:13", () => {
    const palabra = esquemaPalabra.parse(leerArchivo(`${ruta}/Gen.4.13.json`));
    const fuente = testigo(palabra.idOrigen);
    expect(palabra.superficie).toBe(fuente.superficie.replace("/", ""));
    expect(
      Buffer.from(palabra.superficie).includes(Buffer.from("\u05ba")),
    ).toBe(true);
    expect(
      Buffer.from(palabra.superficie).includes(Buffer.from("\u05b9")),
    ).toBe(false);
    expect(
      esquemaPalabra.safeParse({
        ...palabra,
        superficie: palabra.superficie.replace("\u05ba", "\u05b9"),
      }).success,
    ).toBe(false);
  });

  it("rechaza cambios de forma, procedencia, sistema, lema y signos en el contrato", () => {
    const [, palabra] = interlineal("Gen.1.1");
    const [base] = palabra.segmentos;
    for (const cambio of [
      { superficie: palabra.superficie.normalize("NFC") },
      { id: "01Nvk" },
      { signos: ["\u05be"] },
      {
        segmentos: [
          { ...base, procedencia: { ...base.procedencia, indice: 9 } },
        ],
      },
      { segmentos: [{ ...base, lema: "1254a" }] },
      {
        segmentos: [
          { ...base, etiqueta: { sistema: "otro", valor: "HVqp3ms" } },
        ],
      },
      { segmentos: [{ ...base, etiqueta: { sistema: "oshb", valor: "??" } }] },
    ])
      expect(esquemaPalabra.safeParse({ ...palabra, ...cambio }).success).toBe(
        false,
      );

    const invertidas = interlineal("Gen.1.1").reverse();
    expect(esquemaInterlineal.safeParse(invertidas).success).toBe(false);
  });

  it("aplica un parche vigente y falla ante uno vencido o mal formado", () => {
    const { vigente, vencido } = z
      .strictObject({ vigente: esquemaParche, vencido: esquemaParche })
      .parse(leerArchivo(`${ruta}/parches.yaml`));
    const origen = testigo(vigente.idOrigen).morfologia[0];
    expect(aplicarParche(vigente, origen)).toBe(vigente.valorNuevo);
    expect(() => aplicarParche(vencido, origen)).toThrow(/RD-003.*01Nvk/);
    expect(() => aplicarParche(vigente, undefined)).toThrow(/RD-003/);
    expect(esquemaParche.safeParse({ ...vigente, motivo: "" }).success).toBe(
      false,
    );
  });
});

describe("CT-08, CT-09 y CA-15", () => {
  it("representa los comentarios y las referencias cruzadas de los anexos", () => {
    const columnas = z
      .record(
        z.string(),
        z.array(
          z.strictObject({
            transliteracion: z.string(),
            guiaLectura: z.string(),
            analisisEs: z.string(),
          }),
        ),
      )
      .parse(leerArchivo(`${ruta}/columnas-derivadas.yaml`));
    const referencias = z
      .array(esquemaReferencia)
      .parse(leerArchivo(`${ruta}/referencias.yaml`));
    for (const [nombre, osis, total] of [
      ["a", "Gen.1.1", 4],
      ["b", "Gen.1.3", 3],
    ] as const) {
      const comentario = esquemaComentario.parse(
        leerArchivo(`${ruta}/anexo-${nombre}.yaml`),
      );
      expect(comentario.ancla).toBe(osis);
      expect(referencias.filter(({ origen }) => origen === osis)).toHaveLength(
        total,
      );
      expect(columnas[osis]).toHaveLength(interlineal(osis).length);
      expect(glosas(osis).glosas.length).toBeGreaterThan(0);
      const reglas: string[] = [];
      validarComentario(comentario, contexto, (_campo, regla) =>
        reglas.push(regla),
      );
      expect(reglas).toContain("RE-011");
      expect(esPublicable(comentario, "produccion")).toBe(false);
    }
  });

  it("solo publica conjuntos completos y maneja los dos tipos de glosa", () => {
    const pieza = glosas("Gen.1.1");
    const palabras = interlineal(pieza.osis);
    const aprobadas = revisada(pieza);
    expect(pieza.glosas.some(({ tipo }) => tipo === "funcion")).toBe(true);
    expect(pieza.glosas.some(({ tipo }) => tipo === "traduccion")).toBe(true);
    expect(esPublicable(pieza, "preview", palabras)).toBe(true);
    expect(esPublicable(pieza, "produccion", palabras)).toBe(false);
    expect(esPublicable(aprobadas, "produccion", palabras)).toBe(true);
    expect(
      esPublicable(revisada(pieza, "publicado"), "produccion", palabras),
    ).toBe(true);
    expect(esPublicable(aprobadas, "produccion", interlineal("Gen.1.3"))).toBe(
      false,
    );
    expect(
      esPublicable(
        { ...aprobadas, glosas: pieza.glosas.slice(1) },
        "produccion",
        palabras,
      ),
    ).toBe(false);
    expect(
      esquemaGlosas.safeParse({
        ...pieza,
        glosas: [...pieza.glosas, pieza.glosas[0]],
      }).success,
    ).toBe(false);
    expect(
      esquemaGlosas.safeParse({
        ...pieza,
        glosas: [{ ...pieza.glosas[0], estado: "borrador" }],
      }).success,
    ).toBe(false);
  });

  it("exige procedencia OSHB y resuelve 8423+ en el registro, el léxico y las glosas", () => {
    const raiz = mkdtempSync(resolve(ruta, ".temporal-"));
    try {
      // El recorte de Gn 4:22 aporta su propio interlineal y su único lema.
      const carpetas = new Set([
        resolve("data/original/oshb/normalizado"),
        resolve("data/lexico"),
      ]);
      cpSync("data", resolve(raiz, "data"), {
        recursive: true,
        filter: (origen) => !carpetas.has(dirname(resolve(origen))),
      });
      cpSync("content/fichas", resolve(raiz, "content/fichas"), {
        recursive: true,
      });
      restablecerBorradores(raiz);
      const oshb = resolve(raiz, "data/original/oshb");
      const base = palabrasOshb.find(({ idOrigen }) => idOrigen === "01Nvj")!;
      // El recorte tiene una sola palabra para que 8423+ sea la única fuente de la clave 8423.
      const palabra = {
        ...base,
        id: `${base.osis}.1`,
        posicion: 1,
        enlaceSiguiente: "ninguno",
      };
      writeFileSync(
        resolve(oshb, `normalizado/${base.osis}.json`),
        JSON.stringify([palabra]),
      );
      cpSync(`${ruta}/lema-8423.json`, resolve(raiz, "data/lexico/8423.json"));
      const carpetaGlosas = resolve(raiz, "content/glosas");
      mkdirSync(carpetaGlosas, { recursive: true });
      const pieza = esquemaGlosas.parse({
        osis: base.osis,
        estado: "borrador",
        revisadoPor: null,
        fechaRevision: null,
        huellaRevisada: null,
        glosas: [
          {
            idPalabra: base.idOrigen,
            indice: 0,
            tipo: "traduccion",
            texto: "Tubal-caín",
            sentido: "nombre",
          },
        ],
      });
      writeFileSync(
        resolve(carpetaGlosas, `${base.osis}.json`),
        JSON.stringify(pieza),
      );
      expect(validarRepositorio(raiz)).toEqual([]);

      const meta = resolve(oshb, "meta.json");
      writeFileSync(meta, "{}");
      expect(validarRepositorio(raiz)).toContainEqual(
        expect.objectContaining({
          archivo: meta,
          campo: "atribucion",
          regla: "Esquema Zod",
        }),
      );
      rmSync(meta);
      expect(validarRepositorio(raiz)).toContainEqual(
        expect.objectContaining({ archivo: meta, regla: "RL-001" }),
      );
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });

  const objetivo = "content/glosas/Gen.1.3.json";
  const corpus = "data/original/oshb/normalizado/Gen.1.3.json";

  function copiarParaValidar() {
    const raiz = mkdtempSync(resolve(ruta, ".temporal-"));
    onTestFinished(() => rmSync(raiz, { recursive: true, force: true }));
    cpSync("data", resolve(raiz, "data"), { recursive: true });
    cpSync("content", resolve(raiz, "content"), { recursive: true });
    cpSync(TABLA_PRESENTACIONES, resolve(raiz, TABLA_PRESENTACIONES));
    restablecerBorradores(raiz);
    const script = resolve("scripts/editorial/aprobar.ts");
    const validarScript = resolve("scripts/verificar/datos.ts");
    const archivo = resolve(raiz, objetivo);
    const ejecutar = (comando: string, ...args: string[]) =>
      spawnSync(process.execPath, [comando, ...args], {
        cwd: raiz,
        encoding: "utf8",
      });
    const aprobar = () =>
      ejecutar(script, objetivo, "--revisor", "Revisión ficticia");
    const validar = () => ejecutar(validarScript);
    const escribir = (dato: unknown) =>
      writeFileSync(archivo, JSON.stringify(dato));
    return { raiz, archivo, escribir, validar, aprobar };
  }

  it("detecta duplicados de glosas, corpus y texto y un lema ausente", () => {
    const { raiz } = copiarParaValidar();
    for (const [origen, duplicado, regla] of [
      [objetivo, "content/glosas/duplicado.json", "CT-08"],
      [corpus, "data/original/oshb/normalizado/duplicado.json", "CT-05"],
      [
        "data/ediciones/rv1909/texto/Gen.1.1.json",
        "data/ediciones/rv1909/texto/duplicado.json",
        "CT-04",
      ],
    ]) {
      const copia = resolve(raiz, duplicado);
      cpSync(resolve(raiz, origen), copia);
      expect(validarRepositorio(raiz)).toEqual(
        expect.arrayContaining([expect.objectContaining({ regla })]),
      );
      rmSync(copia);
    }
    const rutaLema = resolve(raiz, "data/lexico/1961.json");
    rmSync(rutaLema);
    expect(validarRepositorio(raiz)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          regla: "RD-013",
          campo: expect.stringMatching(/\.lema$/u),
        }),
      ]),
    );
  }, 20_000);

  it("valida anclas, sentidos y desvíos de las glosas", () => {
    const { escribir, validar } = copiarParaValidar();
    const pieza = glosas("Gen.1.3");
    expect(validar().status).toBe(0);
    const [, lema] = pieza.glosas;
    for (const [cambio, diagnostico] of [
      [{ ...lema, idPalabra: "01xeN" }, "RD-013"],
      [{ ...lema, sentido: "inexistente" }, "RD-020"],
      [
        { ...lema, texto: "Un desvío sin motivar", flexion: undefined },
        "RD-020",
      ],
    ] as const) {
      escribir({
        ...pieza,
        glosas: [pieza.glosas[0], cambio, ...pieza.glosas.slice(2)],
      });
      expect(validar().stderr).toContain(diagnostico);
    }
  }, 20_000);

  it("aprueba solo el archivo editorial y detecta una glosa editada", () => {
    const { raiz, archivo, escribir, aprobar, validar } = copiarParaValidar();
    const hashCorpus = () =>
      createHash("sha256")
        .update(readFileSync(resolve(raiz, corpus)))
        .digest("hex");
    const huellaCorpus = hashCorpus();
    const original = readFileSync(archivo, "utf8");
    const pieza = glosas("Gen.1.3");
    expect(validarRepositorio(raiz)).toEqual([]);
    escribir({ ...pieza, glosas: pieza.glosas.slice(1) });
    expect(aprobar().stderr).toContain("glosas | CT-08");
    writeFileSync(archivo, original);
    const resultado = aprobar();
    expect(resultado.stderr).toBe("");
    expect(resultado.status).toBe(0);
    const aprobada = esquemaGlosas.parse(leerArchivo(archivo));
    expect(aprobada).toMatchObject({
      estado: "aprobado",
      revisadoPor: "Revisión ficticia",
    });
    expect(hashCorpus()).toBe(huellaCorpus);
    expect(validar().status).toBe(0);
    escribir({
      ...aprobada,
      glosas: [
        { ...aprobada.glosas[0], texto: "e" },
        ...aprobada.glosas.slice(1),
      ],
    });
    const caducada = validar();
    expect(caducada.status).toBe(1);
    expect(caducada.stderr).toContain("huellaRevisada | RE-051");
  }, 20_000);
});
