import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { stringify } from "yaml";
import { esquemaCanon } from "../../src/contratos/canon.ts";
import {
  esquemaComentario,
  type Comentario,
} from "../../src/contratos/comentario.ts";
import { borrador as metadatosBorrador } from "../fixtures/copiar-sitio.ts";
import { esquemaFicha } from "../../src/contratos/ficha.ts";
import { esquemaFuente } from "../../src/contratos/fuentes.ts";
import { esquemaLexico } from "../../src/contratos/lexico.ts";
import { esquemaReferencia } from "../../src/contratos/referencias.ts";
import { analizarEnLinea } from "../../src/dominio/en-linea.ts";
import { huella } from "../../src/dominio/huella.ts";
import {
  aSlug,
  aUrl,
  compararOsis,
  contiene,
  expandirRango,
  formatearOsis,
  parsearOsis,
} from "../../src/dominio/osis.ts";
import {
  esPublicable,
  tieneRutaPropia,
} from "../../src/dominio/publicacion.ts";
import { referenciasInversas } from "../../src/dominio/referencias.ts";
import {
  leerArchivo,
  mostrarHallazgo,
  validarRepositorio,
} from "../../src/validacion/archivos.ts";
import {
  validarComentario,
  validarLexico,
  validarReferencia,
  validarRevision,
  type Informar,
} from "../../src/validacion/reglas.ts";
import {
  anexoA,
  anexoB,
  canon,
  contexto,
  directa,
  fuente,
  glosas,
  lexico,
  revisada,
  rutaInsumos,
  textoSintetico,
} from "../fixtures/f1a/datos.ts";

function errores(validar: (informar: Informar) => void) {
  const lista: string[] = [];
  validar((campo, regla, correccion) =>
    lista.push(
      mostrarHallazgo({ archivo: "fixture.yaml", campo, regla, correccion }),
    ),
  );
  return lista;
}

describe("CT-01 y CT-10", () => {
  it("expande los límites de Génesis y conserva el orden canónico", () => {
    const inicio = parsearOsis("Gen.1.31", canon).inicio;
    const final = parsearOsis("Gen.5.32", canon).fin;
    const centro = parsearOsis("Gen.2.4", canon).inicio;
    const primerRango = parsearOsis("Gen.1.31-Gen.2.4", canon);
    const segundoRango = parsearOsis("Gen.2.4-Gen.5.32", canon);
    expect(expandirRango(primerRango, canon).map(formatearOsis)).toEqual([
      "Gen.1.31",
      "Gen.2.1",
      "Gen.2.2",
      "Gen.2.3",
      "Gen.2.4",
    ]);
    expect(contiene(primerRango, centro)).toBe(true);
    expect(contiene(segundoRango, centro)).toBe(true);
    expect(contiene(primerRango, final)).toBe(false);
    expect(compararOsis(inicio, final, canon)).toBeLessThan(0);
    expect(formatearOsis(segundoRango)).toBe("Gen.2.4-Gen.5.32");
    expect(
      expandirRango(parsearOsis("Gen.1-Gen.2", canon), canon).map(
        formatearOsis,
      ),
    ).toEqual(["Gen.1", "Gen.2"]);
  });

  it.each([
    "Gen.1.32",
    "Gen.5.33",
    "Gen.51",
    "Otro.1",
    "Gen.01",
    "Gen.2.4-Gen.1.31",
    "Gen.1-Gen.2.4",
    "Gen.50-Exod.1",
  ])("rechaza OSIS inválido %s", (valor) =>
    expect(() => parsearOsis(valor, canon)).toThrow(),
  );

  it("resuelve las rutas desde el canon y la disponibilidad", () => {
    const { inicio } = parsearOsis("Gen.1.3", canon);
    expect(aSlug(inicio, canon)).toBe("genesis");
    const ruta = "/antiguo-testamento/genesis/genesis-1-la-creacion/";
    const rutas = new Map([["Gen.1", ruta]]);
    expect(aUrl(inicio, new Map())).toBeUndefined();
    expect(aUrl(inicio, rutas)).toBe(ruta + "#v3");
    rutas.set("Gen.1.3", ruta + "genesis-1-3-sea-la-luz/");
    expect(aUrl(inicio, rutas)).toBe(rutas.get("Gen.1.3"));
    expect(aUrl(parsearOsis("John.1", canon).inicio, rutas)).toBeUndefined();
  });
});

describe("F1a-CA1 y F1a-CA2", () => {
  it("valida los esquemas y rechaza un registro inválido de cada colección", () => {
    expect(esquemaCanon.safeParse(canon.libros).success).toBe(true);
    expect(esquemaCanon.safeParse(canon.libros.slice(1)).success).toBe(false);
    expect(
      esquemaCanon.safeParse([...canon.libros.slice(1), canon.libros[1]])
        .success,
    ).toBe(false);
    expect(esquemaComentario.safeParse(anexoA).success).toBe(true);
    expect(
      esquemaComentario.safeParse({ ...anexoA, asistidoPorIA: "sí" }).success,
    ).toBe(false);
    expect(esquemaFuente.safeParse(fuente).success).toBe(true);
    expect(esquemaFuente.safeParse({ ...fuente, tipo: "otro" }).success).toBe(
      false,
    );
    expect(esquemaLexico.safeParse(lexico).success).toBe(true);
    expect(esquemaLexico.safeParse({ ...lexico, sentidos: [] }).success).toBe(
      false,
    );
    expect(esquemaReferencia.safeParse(directa).success).toBe(true);
    expect(
      esquemaReferencia.safeParse({ ...directa, procedencia: null }).success,
    ).toBe(false);
  });

  it("calcula las inversas y rechaza almacenarlas", () => {
    expect([...referenciasInversas([directa])]).toEqual([
      [directa.destino, [directa]],
    ]);
    expect(
      esquemaReferencia.safeParse({ ...directa, inversas: [directa] }).success,
    ).toBe(false);
    expect(errores((e) => validarReferencia(directa, contexto, e))).toEqual([]);
    expect(
      errores((e) =>
        validarReferencia({ ...directa, destino: "Gen.1.32" }, contexto, e),
      ).join(),
    ).toContain("destino | RD-013");
  });

  it("valida las formas del comentario de ambos anexos y el léxico", () => {
    for (const pieza of [anexoA, anexoB]) {
      expect(errores((e) => validarComentario(pieza, contexto, e))).toEqual([]);
    }
    expect(errores((e) => validarLexico(lexico, contexto, e))).toEqual([]);
    expect(
      errores((e) =>
        validarLexico({ ...lexico, lema: "ausente" }, contexto, e),
      ).join(),
    ).toContain("lema | RD-013");
    expect(
      errores((e) =>
        validarComentario(anexoA, { ...contexto, fuentes: new Map() }, e),
      ).join(),
    ).toContain("RE-021/RD-013");
    const sinVerificar = new Map([
      [fuente.id, { ...fuente, verificadaPor: null }],
    ]);
    expect(
      errores((e) =>
        validarComentario(
          revisada(anexoA),
          { ...contexto, fuentes: sinVerificar },
          e,
        ),
      ).join(),
    ).toContain("Registra quién verificó");
  });

  it.each([
    ["RE-011", { tipo: "historica" }, anexoA.secciones.explicacion![0].texto],
    [
      "RE-013",
      { tipo: "interpretativa", fuentes: [{ id: fuente.id }] },
      "Lectura sin atribución",
    ],
    ["RE-013", { atribucion: "SE DICE" }, "Lectura con atribución vaga"],
    ["RD-010", {}, "Alfa *beta gamma* delta, ÉPSILON zeta eta theta"],
    ["CT-06", {}, "<em>HTML crudo</em>"],
    ["RD-013", {}, "[[ref:Gen.5.33]]"],
  ] satisfies [
    string,
    Partial<NonNullable<Comentario["secciones"]["explicacion"]>[number]>,
    string,
  ][])("detecta %s en una afirmación inválida", (regla, cambios, texto) => {
    const pieza = structuredClone(anexoA);
    pieza.secciones.explicacion![0] = {
      ...pieza.secciones.explicacion![0],
      ...cambios,
      texto,
    };
    expect(
      errores((e) => validarComentario(pieza, contexto, e)).join(),
    ).toContain(` | ${regla} |`);
  });

  it("permite expresiones breves y reconoce los cuatro marcadores", () => {
    const pieza = structuredClone(anexoA);
    pieza.secciones.explicacion![0].texto = textoSintetico
      .split(" ")
      .slice(0, 7)
      .join(" ");
    expect(errores((e) => validarComentario(pieza, contexto, e))).toEqual([]);
    expect(
      analizarEnLinea("Ejemplo *cursiva* [[he:אב]] [[tr:a]] [[ref:Gen.1.1]]")
        .filter(({ tipo }) => tipo !== "texto")
        .map(({ tipo }) => tipo),
    ).toEqual(["cursiva", "he", "tr", "ref"]);
    for (const texto of [
      "[[otro:x]]",
      "**texto**",
      "[enlace](url)",
      "`código`",
    ]) {
      expect(() => analizarEnLinea(texto)).toThrow();
    }
  });
});

describe("F1a-CA3 y F1a-CA4", () => {
  it("excluye los centinelas en producción y exige sustancia para generar ruta", () => {
    for (const pieza of [anexoA, revisada(anexoB)]) {
      expect(esPublicable(pieza, "produccion")).toBe(false);
      expect(esPublicable(pieza, "preview")).toBe(true);
    }
    expect(tieneRutaPropia(revisada(anexoA, "publicado"), "produccion")).toBe(
      true,
    );
    expect(tieneRutaPropia(revisada(anexoB, "publicado"), "produccion")).toBe(
      false,
    );
    for (const pieza of [
      anexoA,
      revisada(anexoA),
      revisada(anexoA, "publicado"),
    ]) {
      expect(tieneRutaPropia(pieza, "preview")).toBe(true);
      expect(tieneRutaPropia(pieza, "produccion")).toBe(
        pieza.estado === "publicado",
      );
    }
    expect(tieneRutaPropia(anexoB, "preview")).toBe(false);
    const remision = structuredClone(anexoA);
    remision.secciones.explicacion![0].texto = "[[ref:Gen.1.1]]";
    expect(tieneRutaPropia(revisada(remision, "publicado"), "produccion")).toBe(
      false,
    );
  });

  it.each(["aprobado", "publicado"] as const)(
    "detecta cambios y metadatos ausentes en estado %s",
    (estado) => {
      const comentario = revisada(anexoA, estado);
      const entrada = revisada(lexico, estado);
      const conjunto = revisada(glosas, estado);

      expect(
        errores((e) => validarComentario(comentario, contexto, e)),
      ).toEqual([]);
      expect(errores((e) => validarLexico(entrada, contexto, e))).toEqual([]);
      expect(errores((e) => validarRevision(conjunto, e))).toEqual([]);

      comentario.secciones = { ...comentario.secciones, explicacion: [] };
      entrada.sentidos = [
        { ...entrada.sentidos[0], glosa: "Otro significado" },
      ];
      conjunto.glosas = [
        { ...conjunto.glosas[0], texto: "Cambio" },
        ...conjunto.glosas.slice(1),
      ];
      expect(
        errores((e) => validarComentario(comentario, contexto, e)).join(),
      ).toContain("huellaRevisada | RE-051");
      expect(
        errores((e) => validarLexico(entrada, contexto, e)).join(),
      ).toContain("huellaRevisada | RE-051");
      expect(errores((e) => validarRevision(conjunto, e)).join()).toContain(
        "huellaRevisada | RE-051",
      );
      expect(
        errores((e) =>
          validarRevision(
            {
              ...revisada(glosas, estado),
              revisadoPor: null,
              fechaRevision: null,
            },
            e,
          ),
        ),
      ).toHaveLength(2);
      expect(
        huella({ ...conjunto, glosas: [...conjunto.glosas].reverse() }),
      ).not.toBe(huella(conjunto));
      expect(
        huella({
          ...conjunto,
          glosas: [
            { ...conjunto.glosas[0], indice: 9 },
            ...conjunto.glosas.slice(1),
          ],
        }),
      ).not.toBe(huella(conjunto));
    },
  );

  it("ignora el orden de las claves, la tipografía y los metadatos de revisión", () => {
    const pieza = { ...lexico, forma: "  “forma”  de prueba" };
    expect(huella({ ...revisada(pieza), forma: '"forma" de prueba' })).toBe(
      huella(pieza),
    );
  });
});

describe("archivos y editorial:aprobar", () => {
  const temporales: string[] = [];
  const comando = resolve("scripts/editorial/aprobar.ts");
  const comandoValidar = resolve("scripts/verificar/datos.ts");
  const insumos = resolve(rutaInsumos);
  afterEach(() => {
    for (const ruta of temporales.splice(0))
      rmSync(ruta, { recursive: true, force: true });
  });

  function repoFixture() {
    const raiz = mkdtempSync(resolve("tests/fixtures/f1a/.temporal-"));
    temporales.push(raiz);
    for (const carpeta of [
      "data/canon",
      "data/fuentes",
      "content/comentarios",
      "data/lexico",
    ]) {
      mkdirSync(`${raiz}/${carpeta}`, { recursive: true });
    }
    copyFileSync("data/canon/libros.json", `${raiz}/data/canon/libros.json`);
    writeFileSync(`${raiz}/data/fuentes/prueba.json`, JSON.stringify(fuente));
    for (const dir of ["data/ediciones", "content/fichas"])
      cpSync(dir, resolve(raiz, dir), { recursive: true });
    return raiz;
  }

  function orden(raiz: string, nombre: string, ...args: string[]) {
    return spawnSync(
      process.execPath,
      [
        resolve("scripts/editorial", nombre + ".ts"),
        "--insumos",
        insumos,
        ...args,
      ],
      { cwd: raiz, encoding: "utf8" },
    );
  }

  it("verifica solo los ID expresos con persona y fecha de Costa Rica", () => {
    const raiz = repoFixture();
    const reloj = resolve(raiz, "reloj.mjs");
    writeFileSync(
      reloj,
      `import { mock } from "node:test";
      mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-01-01T01:00:00Z") });`,
    );
    const ruta = (id: string) => resolve(raiz, "data/fuentes", id + ".json");
    for (const id of ["uno", "dos", "tres"])
      writeFileSync(
        ruta(id),
        JSON.stringify({
          ...fuente,
          id,
          verificadaPor: null,
          fechaVerificacion: null,
        }),
      );
    const verificar = (...args: string[]) =>
      spawnSync(
        process.execPath,
        [
          "--import",
          reloj,
          resolve("scripts/editorial/verificar-fuentes.ts"),
          "--insumos",
          insumos,
          ...args,
        ],
        { cwd: raiz, encoding: "utf8" },
      );
    expect(verificar("uno").stderr).toContain("--persona");
    for (const id of ["todas", "*", "inexistente"]) {
      expect(verificar("uno", id, "--persona", "Prueba").status).toBe(1);
      expect(leerArchivo(ruta("uno"))).toMatchObject({ verificadaPor: null });
    }
    const resultado = verificar("uno", "dos", "--persona", "Prueba");
    expect(resultado.status, resultado.stderr).toBe(0);
    for (const id of ["uno", "dos"])
      expect(leerArchivo(ruta(id))).toMatchObject({
        verificadaPor: "Prueba",
        fechaVerificacion: "2026-12-31",
      });
    expect(leerArchivo(ruta("tres"))).toMatchObject({
      verificadaPor: null,
      fechaVerificacion: null,
    });
  }, 20000);

  it("valida el lote entero y solo publica aprobaciones vigentes con fuentes verificadas", () => {
    const raiz = repoFixture();
    const ficha = resolve(raiz, "content/fichas/Gen.1.json");
    const yaml = resolve(raiz, "content/comentarios/prueba.yaml");
    const registro = resolve(raiz, "data/fuentes/prueba.json");
    const inicial = JSON.stringify({
      ...esquemaFicha.parse(leerArchivo(ficha)),
      ...metadatosBorrador,
    });
    writeFileSync(ficha, inicial);
    const cabecera =
      "# Borrador de prueba. Pendiente de revisión humana.\n# Conservar esta nota.\n";
    const borrador = cabecera + stringify(anexoA);
    writeFileSync(yaml, borrador);
    const aprobar = () =>
      orden(raiz, "aprobar", ficha, yaml, "--revisor", "Prueba");
    const publicar = () => orden(raiz, "publicar", ficha, yaml);
    expect(publicar().stderr).toContain("aprobado");
    writeFileSync(
      registro,
      JSON.stringify({ ...fuente, fechaVerificacion: null }),
    );
    expect(aprobar().stderr).toContain("RE-021");
    expect(readFileSync(ficha, "utf8")).toBe(inicial);
    expect(readFileSync(yaml, "utf8")).toBe(borrador);
    writeFileSync(registro, JSON.stringify(fuente));
    expect(aprobar().status).toBe(0);
    const aprobada = esquemaComentario.parse(leerArchivo(yaml));
    expect(aprobada.estado).toBe("aprobado");
    const texto = readFileSync(yaml, "utf8");
    expect(texto).not.toContain("Pendiente de revisión humana");
    expect(texto).toContain("# Conservar esta nota.");
    for (const cambio of [
      { revisadoPor: null },
      { fechaRevision: null },
      { huellaRevisada: null },
      { fuentes: [] },
    ]) {
      writeFileSync(yaml, stringify({ ...aprobada, ...cambio }));
      expect(publicar().status).toBe(1);
      expect(leerArchivo(ficha)).toMatchObject({ estado: "aprobado" });
    }
    writeFileSync(yaml, texto.replace("Nota sintética.", "Cambio sustancial."));
    expect(publicar().stderr).toContain("RE-051");
    writeFileSync(yaml, texto);
    for (const cambio of [
      { verificadaPor: null },
      { fechaVerificacion: null },
    ]) {
      writeFileSync(registro, JSON.stringify({ ...fuente, ...cambio }));
      expect(publicar().stderr).toContain("RE-021");
    }
    writeFileSync(registro, JSON.stringify(fuente));
    expect(publicar().status).toBe(0);
    expect(leerArchivo(ficha)).toMatchObject({ estado: "publicado" });
    expect(leerArchivo(yaml)).toEqual({ ...aprobada, estado: "publicado" });
  }, 30000);

  it("valida archivos reales de la fixture y señala archivo, campo, regla y corrección", () => {
    const raiz = repoFixture();
    const archivo = `${raiz}/content/comentarios/prueba.yaml`;
    const rutaLexico = `${raiz}/data/lexico/prueba.json`;
    const comentario = revisada(anexoA);
    const entrada = revisada(lexico, "publicado");
    writeFileSync(archivo, stringify(comentario));
    writeFileSync(rutaLexico, JSON.stringify(entrada));
    expect(validarRepositorio(raiz, contexto)).toEqual([]);
    const validar = () =>
      spawnSync(process.execPath, [comandoValidar, "--insumos", insumos], {
        cwd: raiz,
        encoding: "utf8",
      });
    expect(validar().status).toBe(0);
    const editado = structuredClone(comentario);
    editado.secciones.explicacion![0].texto = "Cambio de contenido.";
    writeFileSync(archivo, stringify(editado));
    writeFileSync(rutaLexico, JSON.stringify({ ...entrada, forma: "cambio" }));
    const resultado = validar();
    expect(resultado.status).toBe(1);
    expect(resultado.stderr).toContain("huellaRevisada | RE-051");
    const hallazgos = validarRepositorio(raiz, contexto);
    expect(hallazgos.map(({ archivo }) => archivo)).toEqual([
      archivo,
      rutaLexico,
    ]);
    expect(mostrarHallazgo(hallazgos[0])).toContain(
      `${archivo} | huellaRevisada | RE-051 | Devuelve la pieza`,
    );
    writeFileSync(archivo, "tipo: capitulo\ntipo: libro\n");
    expect(validarRepositorio(raiz, contexto)[0]).toMatchObject({
      archivo,
      campo: "$",
      regla: "Formato",
    });
  }, 20_000);

  it("acepta tipos y lemas distintos y rechaza los archivos duplicados", () => {
    const raiz = repoFixture();
    const comentario = `${raiz}/content/comentarios/a.yaml`;
    const otroComentario = `${raiz}/content/comentarios/b.yaml`;
    const entrada = `${raiz}/data/lexico/a.json`;
    const otraEntrada = `${raiz}/data/lexico/b.json`;
    const otroLema = "9000 b";
    const insumosDuplicados = {
      ...contexto,
      lemas: new Set([lexico.lema, otroLema]),
    };

    writeFileSync(comentario, stringify(anexoA));
    writeFileSync(
      otroComentario,
      stringify({ ...anexoA, tipo: "capitulo", ancla: "Gen.1" }),
    );
    writeFileSync(entrada, JSON.stringify(lexico));
    writeFileSync(otraEntrada, JSON.stringify({ ...lexico, lema: otroLema }));
    expect(validarRepositorio(raiz, insumosDuplicados)).toEqual([]);

    writeFileSync(
      otroComentario,
      stringify({ ...anexoA, ancla: `${anexoA.ancla}-${anexoA.ancla}` }),
    );
    writeFileSync(otraEntrada, JSON.stringify(lexico));
    const hallazgos = validarRepositorio(raiz, insumosDuplicados);
    expect(hallazgos.map(mostrarHallazgo)).toEqual([
      expect.stringContaining(
        `${otroComentario} | tipo/ancla | RD-011 | Consolida`,
      ),
      expect.stringContaining(`${otraEntrada} | lema | RD-020 | Reúne`),
    ]);
    expect(hallazgos[0].correccion).toContain(comentario);
    expect(hallazgos[1].correccion).toContain(entrada);
  });

  it("exige revisor y rechaza la pieza inválida antes de escribir", () => {
    const raiz = repoFixture();
    const ruta = "content/comentarios/prueba.yaml";
    const archivo = `${raiz}/${ruta}`;
    const pieza = {
      ...anexoA,
      secciones: { notasLinguisticas: anexoA.secciones.notasLinguisticas },
    };
    const invalida = stringify({ ...pieza, fuentes: [] });
    writeFileSync(archivo, invalida);
    const ejecutar = (...argumentos: string[]) =>
      spawnSync(
        process.execPath,
        [comando, ruta, "--insumos", insumos, ...argumentos],
        {
          cwd: raiz,
          encoding: "utf8",
        },
      );
    expect(ejecutar().stderr).toContain("--revisor");
    const rechazo = ejecutar("--revisor", "Revisor ficticio");
    expect(rechazo.status).toBe(1);
    expect(rechazo.stderr).toContain("fuentes | RD-012");
    expect(readFileSync(archivo, "utf8")).toBe(invalida);

    writeFileSync(archivo, stringify(pieza));
    expect(
      execFileSync(
        process.execPath,
        [comando, ruta, "--insumos", insumos, "--revisor", "Revisor ficticio"],
        { cwd: raiz, encoding: "utf8" },
      ),
    ).toContain("Revisión registrada");
    expect(leerArchivo(archivo)).toMatchObject({
      estado: "aprobado",
      revisadoPor: "Revisor ficticio",
      huellaRevisada: huella(pieza),
    });
    expect(validarRepositorio(raiz, contexto)).toEqual([]);
  }, 20_000);
});
