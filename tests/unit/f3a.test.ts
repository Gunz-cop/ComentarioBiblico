import { borrador, restablecerBorradores } from "../fixtures/copiar-sitio.ts";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  esquemaComentario,
  type Comentario,
} from "../../src/contratos/comentario.ts";
import { esquemaFicha, type Ficha } from "../../src/contratos/ficha.ts";
import { aUrl, parsearOsis } from "../../src/dominio/osis.ts";
import { coincideCita, rutasBiblicas } from "../../src/dominio/rutas.ts";
import { indexarRutas } from "../../src/dominio/silo.ts";
import {
  leerArchivo,
  validarRepositorio,
} from "../../src/validacion/archivos.ts";
import {
  validarComentario,
  validarRevision,
} from "../../src/validacion/reglas.ts";
import { validarFichas } from "../../src/validacion/silo.ts";
import {
  anexoA,
  canon,
  contexto,
  revisada,
  fuente,
} from "../fixtures/f1a/datos.ts";

const leer = (pagina: string) => ({
  ...esquemaFicha.parse(leerArchivo("content/fichas/" + pagina + ".json")),
  ...borrador,
});
const cap = leer("Gen.1");
const art = leer("Gen.1.1");
const base = ["inicio", "antiguo", "nuevo", "apocrifos", "Gen", "Gen.1"].map(
  leer,
);
const pericopa = (ancla: string): Comentario => ({
  ...anexoA,
  tipo: "pericopa",
  ancla,
});
const rango = pericopa("Gen.1.1-Gen.1.3");
const fichaRango = {
  ...art,
  pagina: rango.ancla,
  final: "genesis-1-1-3-los-cielos",
  titulo: "Pasaje",
  descripcion: "Texto del pasaje.",
};
const publicar = (f: Ficha) => revisada(f, "publicado");

function errores(fichas: Ficha[], articulos: string[] = []) {
  const errores: string[] = [];
  const informar = (campo: string, _regla: string, mensaje: string) =>
    errores.push(campo + " " + mensaje);
  validarFichas(
    canon,
    fichas.map((ficha) => ({ ficha, informar })),
    new Set(["Gen.1"]),
    new Set(articulos),
    informar,
  );
  return errores.join("\n");
}

describe("CT-10 · fichas", () => {
  it("exige exactamente las fichas de los portales, libros y capítulos disponibles y de cada artículo", () => {
    expect(errores(base)).toBe("");
    for (const f of base)
      expect(errores(base.filter((x) => x !== f))).toContain(
        "Añade la ficha de " + f.pagina + ".",
      );
    for (const f of [art, fichaRango]) {
      expect(errores(base, [f.pagina])).toContain(
        "Añade la ficha de " + f.pagina,
      );
      expect(errores([...base, f], [f.pagina])).toBe("");
    }
    expect(errores([...base, leer("Gen.2")])).toContain("texto cargado");
    expect(
      errores([
        ...base,
        { ...cap, pagina: "Gen.6", final: "genesis-6-dos-palabras" },
      ]),
    ).toContain("texto cargado");
  });
  it("detecta página, URL, título y descripción duplicados incluso en borrador", () => {
    const duplicados = errores([
      ...base,
      { ...cap, titulo: cap.titulo.toUpperCase() },
    ]);
    for (const campo of ["pagina", "url", "titulo", "descripcion"])
      expect(duplicados).toContain(campo + " Evita");
    expect(errores([...base, art, fichaRango])).toBe("");
  });
  it.each([
    ["titulo", 60],
    ["descripcion", 155],
  ] as const)("limita %s", (campo, n) => {
    expect(
      esquemaFicha.safeParse({ ...art, [campo]: "a".repeat(n) }).success,
    ).toBe(true);
    expect(
      esquemaFicha.safeParse({ ...art, [campo]: "a".repeat(n + 1) }).success,
    ).toBe(false);
  });
  it("exige principal, acepta secundarias y reserva final para capítulos y artículos", () => {
    expect(
      esquemaFicha.safeParse({ ...art, secundarias: ["hebreo"] }).success,
    ).toBe(true);
    for (const dato of [
      { ...art, principal: " " },
      { ...art, secundarias: [""] },
      { ...base[0], final: "genesis-1-la-luz" },
      { ...base[4], final: "genesis-1-la-luz" },
      { ...cap, final: undefined },
      { ...art, final: undefined },
    ])
      expect(esquemaFicha.safeParse(dato).success).toBe(false);
  });
  it.each([
    "creacion",
    "uno-dos-tres-cuatro-cinco-seis",
    "La-luz",
    "la-creación",
    "los-niños",
    "dos--palabras",
    "dos-1",
  ])("rechaza %s", (s) => {
    expect(
      esquemaFicha.safeParse({ ...cap, final: "genesis-1-" + s }).success,
    ).toBe(false);
  });
  it("comprueba la cita completa incluso al cruzar capítulos", () => {
    for (const [pagina, prefijo] of [
      ["Gen.1", "genesis-1"],
      ["Gen.1.1", "genesis-1-1"],
      ["Gen.1.4-Gen.1.5", "genesis-1-4-5"],
      ["Gen.1.31-Gen.2.3", "genesis-1-31-2-3"],
    ]) {
      const r = parsearOsis(pagina, canon);
      for (const fin of ["la-luz", "uno-dos-tres-cuatro-cinco"])
        expect(coincideCita(prefijo + "-" + fin, canon.libros[0], r)).toBe(
          true,
        );
      expect(coincideCita(prefijo + "-9-la-luz", canon.libros[0], r)).toBe(
        false,
      );
    }
    for (const f of [cap, art, fichaRango])
      expect(errores([...base, { ...f, final: "genesis-2-la-luz" }])).toContain(
        "cita canónica",
      );
  });
});

describe("RF-014 · enlaces", () => {
  const ruta = "/antiguo-testamento/genesis/genesis-1-la-creacion/";
  const fichas = [...base, art, fichaRango].map(publicar);
  const uno = parsearOsis("Gen.1.1", canon).inicio;
  const tres = parsearOsis("Gen.1.3", canon).inicio;
  it("usa el portal del canon y da prioridad a los deuterocanónicos", () => {
    const rutas = indexarRutas(canon, base, [], "preview");
    expect([...rutas.values()]).toEqual([
      "/",
      "/antiguo-testamento/",
      "/nuevo-testamento/",
      "/libros-apocrifos/",
      "/antiguo-testamento/genesis/",
      ruta,
    ]);
    expect(
      rutasBiblicas.libro(canon.libros.find((l) => l.osis === "John")!),
    ).toBe("/nuevo-testamento/juan/");
    expect(
      rutasBiblicas.libro({
        ...canon.libros[0],
        slug: "tobias",
        deuterocanonico: true,
      }),
    ).toBe("/libros-apocrifos/tobias/");
    expect(aUrl({ libro: "Gen", capitulo: 6 }, rutas)).toBeUndefined();
  });
  it("conserva la dirección del artículo al cambiar solo el título de la ficha", () => {
    for (const titulo of [art.titulo, "Otro título"]) {
      const rutas = indexarRutas(
        canon,
        [...base, { ...art, titulo }],
        [anexoA],
        "preview",
      );
      expect(rutas.get(art.pagina)).toBe(ruta + "genesis-1-1-en-el-principio/");
    }
  });
  it("prefiere el individual, después el rango inclusivo y al final el ancla", () => {
    const ambos = [anexoA, rango].map((c) => revisada(c, "publicado"));
    const rutas = indexarRutas(canon, fichas, ambos, "produccion");
    expect(aUrl(uno, rutas)).toBe(ruta + "genesis-1-1-en-el-principio/");
    expect(aUrl(tres, rutas)).toBe(ruta + fichaRango.final + "/");
    expect(
      aUrl(uno, indexarRutas(canon, fichas, [ambos[1]], "produccion")),
    ).toBe(aUrl(tres, rutas));
    expect(aUrl(tres, indexarRutas(canon, fichas, [rango], "produccion"))).toBe(
      ruta + "#v3",
    );
    expect(aUrl(uno, indexarRutas(canon, fichas, [], "produccion"))).toBe(
      ruta + "#v1",
    );
  });
  it("en producción exige ficha y comentario publicados con contenido sustancial", () => {
    for (const f of [art, revisada(art)]) {
      const lista = [...base.map(publicar), f];
      expect(
        aUrl(
          uno,
          indexarRutas(
            canon,
            lista,
            [revisada(anexoA, "publicado")],
            "produccion",
          ),
        ),
      ).toBe(ruta + "#v1");
      expect(
        aUrl(uno, indexarRutas(canon, lista, [anexoA], "preview")),
      ).toContain("en-el-principio");
    }
    expect(indexarRutas(canon, base, [], "produccion").size).toBe(0);
    expect(
      aUrl(
        uno,
        indexarRutas(
          canon,
          [publicar(art)],
          [revisada(anexoA, "publicado")],
          "produccion",
        ),
      ),
    ).toBeUndefined();
    expect(
      aUrl(
        uno,
        indexarRutas(
          canon,
          fichas,
          [revisada({ ...rango, secciones: {} }, "publicado")],
          "produccion",
        ),
      ),
    ).toBe(ruta + "#v1");
  });
});

describe("CT-06 · comentario", () => {
  const afirmacion = {
    ...anexoA.secciones.explicacion![0],
    subtitulo: "Inicio",
  };
  function comprobar(c: Comentario, idOrigen: string) {
    const fallos: string[] = [];
    validarComentario(
      {
        ...c,
        secciones: {
          ...c.secciones,
          palabras: [{ idOrigen, afirmaciones: [afirmacion] }],
        },
      },
      {
        ...contexto,
        palabrasOrigen: new Map([
          ["a", "Gen.1.1"],
          ["b", "Gen.1.3"],
          ["c", "Gen.1.4"],
        ]),
      },
      (campo) => fallos.push(campo),
    );
    return fallos;
  }
  it("reserva pericopa para rangos de varios versículos", () => {
    expect(comprobar(rango, "a")).toEqual([]);
    expect(comprobar(pericopa("Gen.1.1"), "a")).toEqual(["ancla"]);
  });
  it("resuelve idOrigen dentro del versículo o del rango", () => {
    expect(comprobar(anexoA, "a")).toEqual([]);
    expect(comprobar(rango, "b")).toEqual([]);
    for (const [c, id] of [
      [anexoA, "b"],
      [rango, "c"],
      [rango, "?"],
    ] as const)
      expect(comprobar(c, id)).toEqual(["secciones.palabras.0.idOrigen"]);
    expect(
      esquemaComentario.safeParse({
        ...rango,
        secciones: { palabras: [{ idOrigen: "a", afirmaciones: [] }] },
      }).success,
    ).toBe(false);
  });
  it.each(["profecia", "sucesos"])("valida %s y subtítulos", (seccion) => {
    const pieza = esquemaComentario.parse({
      ...anexoA,
      secciones: { ...anexoA.secciones, [seccion]: [afirmacion] },
    });
    expect(comprobar(pieza, "a")).toEqual([]);
    expect(
      esquemaComentario.safeParse({
        ...pieza,
        secciones: { [seccion]: [{ ...afirmacion, subtitulo: " " }] },
      }).success,
    ).toBe(false);
    expect(
      comprobar(
        {
          ...pieza,
          secciones: {
            ...pieza.secciones,
            [seccion]: [
              { texto: "Ejemplo", tipo: "historica", subtitulo: "<b>" },
            ],
          },
        },
        "a",
      ),
    ).toEqual([
      "secciones." + seccion + ".0.fuentes",
      "secciones." + seccion + ".0.subtitulo",
    ]);
  });
  it("exige fuente en cada afirmación de palabras", () => {
    const fallos: string[] = [];
    validarComentario(
      {
        ...anexoA,
        secciones: {
          ...anexoA.secciones,
          palabras: [
            {
              idOrigen: "a",
              afirmaciones: [{ texto: "X", tipo: "linguistica" }],
            },
          ],
        },
      },
      { ...contexto, palabrasOrigen: new Map([["a", "Gen.1.1"]]) },
      (campo) => fallos.push(campo),
    );
    expect(fallos).toEqual(["secciones.palabras.0.afirmaciones.0.fuentes"]);
  });
});

it("aprueba la ficha solo tras validar y rechaza rangos publicados solapados", () => {
  const raiz = mkdtempSync(resolve("tests/fixtures/f1a/.temporal-"));
  try {
    for (const dir of ["data/canon", "data/ediciones", "content/fichas"])
      cpSync(dir, resolve(raiz, dir), { recursive: true });
    restablecerBorradores(raiz);
    const escribir = (p: string, d: unknown) =>
      writeFileSync(resolve(raiz, p), JSON.stringify(d));
    const archivo = "content/fichas/Gen.1.json";
    // Las 19:00 del 31 de diciembre en Costa Rica.
    const reloj = resolve(raiz, "reloj.mjs");
    writeFileSync(
      reloj,
      `import { mock } from "node:test";
      mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-01-01T01:00:00Z") });`,
    );
    const aprobar = () =>
      execFileSync(
        process.execPath,
        [
          "--import",
          reloj,
          resolve("scripts/editorial/aprobar.ts"),
          archivo,
          "--revisor",
          "Prueba",
        ],
        { cwd: raiz, stdio: "pipe" },
      );
    escribir(archivo, { ...cap, final: "genesis-2-la-luz" });
    expect(aprobar).toThrow();
    escribir(archivo, cap);
    aprobar();
    const ficha = esquemaFicha.parse(leerArchivo(resolve(raiz, archivo)));
    expect(ficha.estado).toBe("aprobado");
    expect(ficha.fechaRevision).toBe("2026-12-31");
    const errores: string[] = [];
    const modificada = { ...ficha, principal: "Cambio" };
    validarRevision(modificada, (c) => errores.push(c));
    expect(errores).toEqual(["huellaRevisada"]);
    for (const dir of ["content/comentarios", "data/fuentes"])
      mkdirSync(resolve(raiz, dir), { recursive: true });
    escribir("data/fuentes/prueba.json", fuente);
    escribir("content/comentarios/a.yaml", revisada(rango, "publicado"));
    escribir("content/fichas/a.json", fichaRango);
    for (const v of [4, 3]) {
      const otro = pericopa("Gen.1." + v + "-Gen.1.5");
      escribir("content/fichas/b.json", {
        ...art,
        pagina: otro.ancla,
        final: "genesis-1-" + v + "-5-otra-ficha",
        titulo: "Otra",
        descripcion: "Segunda ficha",
      });
      escribir("content/comentarios/b.yaml", otro);
      expect(validarRepositorio(raiz)).toEqual([]);
      escribir("content/comentarios/b.yaml", revisada(otro, "publicado"));
      expect(validarRepositorio(raiz).map((x) => x.campo)).toEqual(
        v === 4 ? [] : ["ancla"],
      );
    }
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}, 20000);
