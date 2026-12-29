import { describe, expect, it } from "vitest";
import {
  esquemaComentario,
  type Lectura,
} from "../../src/contratos/comentario.ts";
import { esquemaFuente } from "../../src/contratos/fuentes.ts";
import { agruparLecturas, construirCuadro } from "../../src/dominio/cuadro.ts";
import { ordenarVersiones } from "../../src/dominio/traducciones.ts";
import { interpretarPresentaciones } from "../../src/validacion/presentaciones.ts";
import { validarComentario } from "../../src/validacion/reglas.ts";
import { anexoA, contexto, fuente, revisada } from "../fixtures/f1a/datos.ts";

const tabla = `
## Judíos

| Nombre | Presentación |
|---|---|
| Rabino | rabino de prueba |

## Cristianos

| Nombre | Presentación |
|---|---|
| Obispo | obispo de prueba |

## Obras y versiones

| Nombre | Presentación | Tradición |
|---|---|---|
| Versión | una Biblia de prueba | cristiana |
| Diccionario | un diccionario | — |

## Pendientes de aprobación

| Nombre | Presentación | Tradición |
|---|---|---|
| Estudiosa | en un estudio de prueba | académica |
| Dudoso | comentarista de prueba | por decidir |
`;
const presentaciones = interpretarPresentaciones(tabla, (campo) => {
  throw new Error(campo);
});

describe("tabla de presentaciones", () => {
  it("saca la tradición de la sección o de la columna y marca lo pendiente", () => {
    expect(
      Array.from(presentaciones, ([nombre, p]) => [
        nombre,
        p.tradicion,
        p.pendiente,
      ]),
    ).toEqual([
      ["Rabino", "judía", false],
      ["Obispo", "cristiana", false],
      ["Versión", "cristiana", false],
      ["Diccionario", undefined, false],
      ["Estudiosa", "académica", true],
      ["Dudoso", undefined, true],
    ]);
  });
  it("rechaza filas repetidas, incompletas o con otra tradición", () => {
    const fallos: string[] = [];
    interpretarPresentaciones(
      "## Obras y versiones\n| A | a | — |\n| A | a | — |\n| B | | — |\n| C | c | rusa |",
      (campo) => fallos.push(campo),
    );
    expect(fallos).toEqual(["A", "B", "C"]);
  });
});

const biblia = (id: string, anio: number, nombreCorto?: string) =>
  esquemaFuente.parse({
    ...fuente,
    id,
    anio,
    nombreCorto,
    tipo: "edicion-del-texto",
  });
const fuentes = new Map([
  [fuente.id, fuente],
  ["vieja", biblia("vieja", 1909, "Biblia 1909")],
  ["media", biblia("media", 1996, "Biblia media")],
  ["nueva", biblia("nueva", 2022, "Biblia nueva")],
  ["sin-nombre", biblia("sin-nombre", 2000)],
]);
const cita = (id: string) => ({ id, localizador: "Génesis 1:1" });
const explicacion = {
  texto: "Explicación de prueba.",
  tipo: "linguistica",
  fuentes: [{ id: fuente.id }],
};
const traduccion = {
  idOrigen: "a",
  versiones: [
    { expresion: "uno", biblias: [cita("nueva"), cita("media")] },
    { expresion: "dos", biblias: [cita("vieja")] },
  ],
  afirmaciones: [explicacion],
};
const lectura = (dato: Partial<Lectura>) => ({
  texto: "Lectura de prueba.",
  tipo: "interpretativa",
  fuentes: [{ id: fuente.id }],
  ...dato,
});
const buenas = [
  lectura({
    pregunta: "¿Qué es?",
    subtitulo: "Una cosa",
    atribucion: "Rabino y Estudiosa",
    autores: ["Rabino", "Estudiosa"],
  }),
  lectura({
    pregunta: "¿Qué es?",
    subtitulo: "Otra cosa",
    atribucion: "Obispo",
    autores: ["Obispo"],
  }),
];
const datos = (secciones: object, citadas: string[] = [fuente.id]) => ({
  ...anexoA,
  fuentes: citadas,
  secciones,
});
function errores(pieza: unknown) {
  const fallos: string[] = [];
  validarComentario(
    esquemaComentario.parse(pieza),
    {
      ...contexto,
      fuentes,
      presentaciones,
      palabrasOrigen: new Map([
        ["a", "Gen.1.1"],
        ["b", "Gen.1.2"],
      ]),
    },
    (campo, regla) =>
      fallos.push(regla + " " + campo.replace("secciones.", "")),
  );
  return fallos;
}
const todas = [fuente.id, "vieja", "media", "nueva"];

describe("Por qué tu Biblia dice eso", () => {
  it("acepta una palabra con sus versiones y cuenta sus fuentes", () => {
    expect(errores(datos({ traducciones: [traduccion] }, todas))).toEqual([]);
    expect(errores(datos({ traducciones: [traduccion] }))).toEqual([
      "RD-012 fuentes",
    ]);
  });
  it("exige una sola palabra, dos versiones, localizador y explicación", () => {
    for (const traducciones of [
      [],
      [traduccion, traduccion],
      [{ ...traduccion, versiones: traduccion.versiones.slice(1) }],
      [{ ...traduccion, afirmaciones: [] }],
      [
        {
          ...traduccion,
          versiones: [
            traduccion.versiones[0],
            { expresion: "dos", biblias: [{ id: "vieja" }] },
          ],
        },
      ],
    ])
      expect(
        esquemaComentario.safeParse(datos({ traducciones }, todas)).success,
      ).toBe(false);
  });
  it.each([
    [
      "una cita larga",
      "CT-06 traducciones.0.versiones.1.expresion",
      {
        expresion: "una frase que ya tiene siete palabras",
        biblias: [cita("vieja")],
      },
    ],
    [
      "la misma expresión repetida",
      "CT-06 traducciones.0.versiones.1.expresion",
      { expresion: "«Uno»", biblias: [cita("vieja")] },
    ],
  ])("rechaza %s", (_, fallo, version) => {
    const versiones = [traduccion.versiones[0], version];
    expect(
      errores(datos({ traducciones: [{ ...traduccion, versiones }] }, todas)),
    ).toEqual([fallo]);
  });
  it("rechaza una Biblia repetida, una fuente que no es Biblia y una palabra ajena", () => {
    const con = (id: string) => ({
      ...traduccion,
      versiones: [
        traduccion.versiones[0],
        { expresion: "dos", biblias: [cita("vieja"), cita(id)] },
      ],
    });
    const campo = "traducciones.0.versiones.1.biblias.1.id";
    expect(errores(datos({ traducciones: [con("media")] }, todas))).toEqual([
      "CT-06 " + campo,
    ]);
    expect(errores(datos({ traducciones: [con(fuente.id)] }, todas))).toEqual([
      "CT-07 " + campo,
    ]);
    expect(
      errores(
        datos({ traducciones: [con("sin-nombre")] }, [...todas, "sin-nombre"]),
      ),
    ).toEqual(["CT-07 " + campo]);
    expect(
      errores(
        datos({ traducciones: [{ ...traduccion, idOrigen: "b" }] }, todas),
      ),
    ).toEqual(["CT-06 traducciones.0.idOrigen"]);
  });
  it("ordena por año y pone el año junto al nombre", () => {
    const pieza = esquemaComentario.parse(
      datos({ traducciones: [traduccion] }, todas),
    );
    const versiones = ordenarVersiones(
      pieza.secciones.traducciones![0],
      fuentes,
    );
    expect(versiones.map((v) => [v.expresion, v.biblias])).toEqual([
      ["dos", ["Biblia 1909"]],
      ["uno", ["Biblia media (1996)", "Biblia nueva (2022)"]],
    ]);
    expect(versiones[1].citas.fuentes.map(({ id }) => id)).toEqual([
      "media",
      "nueva",
    ]);
  });
});

describe("Quién lo lee cómo", () => {
  it("sale de otras lecturas y de la tabla, numerado por pregunta", () => {
    const pieza = esquemaComentario.parse(
      datos({
        otrasLecturas: [
          ...buenas,
          lectura({ subtitulo: "Suelta", atribucion: "Rabino" }),
        ],
      }),
    );
    expect(errores(pieza)).toEqual([]);
    const lecturas = pieza.secciones.otrasLecturas!;
    const { cuadro, numeradas } = construirCuadro(lecturas, presentaciones);
    expect(cuadro).toEqual([
      {
        pregunta: "¿Qué es?",
        lecturas: [
          {
            id: "lectura-1-1",
            numero: 1,
            titulo: "Una cosa",
            autores: [
              { nombre: "Rabino", tradicion: "judía" },
              { nombre: "Estudiosa", tradicion: "académica" },
            ],
          },
          {
            id: "lectura-1-2",
            numero: 2,
            titulo: "Otra cosa",
            autores: [{ nombre: "Obispo", tradicion: "cristiana" }],
          },
        ],
      },
    ]);
    expect(numeradas.has(lecturas[2])).toBe(false);
    expect(agruparLecturas(lecturas).map((g) => g.lecturas.length)).toEqual([
      2, 1,
    ]);
  });
  it("sin preguntas no hay cuadro", () => {
    const sueltas = [lectura({ atribucion: "Rabino" })] as Lectura[];
    expect(construirCuadro(sueltas, presentaciones).cuadro).toEqual([]);
  });
  it.each<[string, string[], Partial<Lectura>[]]>([
    [
      "un autor que no está en la tabla",
      ["RE-040 otrasLecturas.0.autores.0"],
      [{ autores: ["Nadie"], atribucion: "Nadie" }],
    ],
    [
      "un autor ausente de la atribución",
      ["RE-013 otrasLecturas.0.autores.1"],
      [{ autores: ["Rabino", "Obispo"] }],
    ],
    [
      "un autor repetido",
      ["CT-06 otrasLecturas.0.autores.1"],
      [{ autores: ["Rabino", "Rabino"] }],
    ],
    [
      "una lectura sin subtítulo",
      ["CT-06 otrasLecturas.0.subtitulo"],
      [{ subtitulo: undefined }],
    ],
    [
      "una pregunta con una sola lectura",
      ["CT-06 otrasLecturas"],
      [{}, { autores: undefined }],
    ],
    [
      "autores sin pregunta",
      ["CT-06 otrasLecturas.0.pregunta", "CT-06 otrasLecturas"],
      [{ pregunta: undefined }],
    ],
  ])("rechaza %s", (_, fallos, cambios) => {
    const otrasLecturas = buenas.map((b, i) => ({ ...b, ...cambios[i] }));
    expect(errores(datos({ otrasLecturas }))).toEqual(fallos);
  });
  it("pide seguidas las lecturas de una misma pregunta", () => {
    const suelta = lectura({ atribucion: "Rabino" });
    expect(
      errores(datos({ otrasLecturas: [buenas[0], suelta, buenas[1]] })),
    ).toEqual(["CT-06 otrasLecturas.2.pregunta"]);
  });
  it("no deja aprobar con autores pendientes o sin tradición", () => {
    const aprobar = (otrasLecturas: unknown[]) =>
      errores(revisada(esquemaComentario.parse(datos({ otrasLecturas }))));
    expect(aprobar(buenas)).toEqual(["RE-040 otrasLecturas.0.autores.1"]);
    const decididas = [
      { ...buenas[0], autores: ["Rabino"] },
      { ...buenas[1], autores: ["Dudoso"], atribucion: "Dudoso" },
    ];
    expect(aprobar(decididas)).toEqual(["RE-040 otrasLecturas.1.autores.0"]);
    expect(aprobar([decididas[0], buenas[1]])).toEqual([]);
  });
});
