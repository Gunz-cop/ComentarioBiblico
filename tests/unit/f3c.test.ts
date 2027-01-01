import { expect, it } from "vitest";
import { esquemaComentario } from "../../src/contratos/comentario.ts";
import { institucionales, portadas } from "../../src/contratos/ficha.ts";
import { esquemaPortada } from "../../src/contratos/portada.ts";
import { anotar } from "../../src/dominio/notas.ts";
import {
  validarComentario,
  validarPortada,
} from "../../src/validacion/reglas.ts";
import { anexoA, contexto, fuente } from "../fixtures/f1a/datos.ts";

const pregunta = {
  subtitulo: "¿Por qué se dice así?",
  texto: "Respuesta de prueba.",
  tipo: "linguistica" as const,
  fuentes: [{ id: fuente.id }],
};
function comentario(afirmacion: unknown) {
  return { ...anexoA, secciones: { preguntas: [afirmacion] } };
}
function errores(datos: unknown) {
  const hallazgos: string[] = [];
  validarComentario(esquemaComentario.parse(datos), contexto, (campo, regla) =>
    hallazgos.push(regla + " " + campo),
  );
  return hallazgos;
}

it.each([undefined, "   "])(
  "exige subtítulo en la pregunta (%s)",
  (subtitulo) => {
    expect(
      esquemaComentario.safeParse(comentario({ ...pregunta, subtitulo }))
        .success,
    ).toBe(false);
  },
);
it("RE-011 exige respaldo para la respuesta y admite una observación literaria con referencia", () => {
  const sinFuente = { ...pregunta, fuentes: undefined };
  expect(errores({ ...comentario(sinFuente), fuentes: [] })).toEqual([
    "RE-011 secciones.preguntas.0.fuentes",
  ]);
  expect(
    errores({
      ...comentario({ ...sinFuente, tipo: "literaria", refs: ["Gen.1.1"] }),
      fuentes: [],
    }),
  ).toEqual([]);
});
it("RE-013 permite «se dice» solo en el subtítulo de preguntas", () => {
  expect(errores(comentario(pregunta))).toEqual([]);
  expect(
    errores(comentario({ ...pregunta, texto: "Se dice que sí." })),
  ).toEqual(["RE-013 secciones.preguntas.0.texto"]);
  expect(
    errores({ ...anexoA, secciones: { explicacion: [pregunta] } }),
  ).toEqual(["RE-013 secciones.explicacion.0.subtitulo"]);
  expect(
    errores(
      comentario({
        ...pregunta,
        subtitulo: "¿Qué se dice en [[ref:Gen.999]]?",
      }),
    ),
  ).toEqual(["RD-013 secciones.preguntas.0.subtitulo"]);
});

it("numera por primera cita y agrupa localizadores sin perder llamadas intercaladas", () => {
  const grupo = [
    { ...pregunta, fuentes: [{ id: "b", localizador: "p. 2" }, { id: "a" }] },
    { ...pregunta, fuentes: [{ id: "b", localizador: "p. 3" }] },
    { ...pregunta, fuentes: [{ id: "a" }, { id: "b", localizador: "p. 2" }] },
  ];
  const { bibliografia, llamadas } = anotar(grupo);
  expect(bibliografia.map((obra) => obra.id)).toEqual(["b", "a"]);
  expect(grupo.flatMap((a) => llamadas.get(a)!.map((l) => l.n))).toEqual([
    1, 2, 1, 2, 1,
  ]);
  expect([...bibliografia[0].retornos]).toEqual([
    [
      "p. 2",
      [
        { id: "nota-0-0", numero: 1 },
        { id: "nota-2-1", numero: 3 },
      ],
    ],
    ["p. 3", [{ id: "nota-1-0", numero: 2 }]],
  ]);
  expect(bibliografia[1].retornos.get(undefined)).toHaveLength(2);
});

const sitio = { tipo: "institucional", texto: "Cómo trabajamos." };
const pieza = {
  estado: "borrador",
  revisadoPor: null,
  fechaRevision: null,
  huellaRevisada: null,
  afirmaciones: [sitio],
  fuentes: [],
};
it.each(["inicio", ...institucionales])(
  "admite afirmaciones sobre el sitio en %s",
  (pagina) => {
    const errores: string[] = [];
    validarPortada(
      esquemaPortada.parse({ ...pieza, pagina }),
      contexto,
      (_, regla) => errores.push(regla),
    );
    expect(errores).toEqual([]);
  },
);
it("mantiene RE-011 para afirmaciones históricas en Inicio", () => {
  const errores: string[] = [];
  validarPortada(
    esquemaPortada.parse({
      ...pieza,
      pagina: "inicio",
      afirmaciones: [sitio, { tipo: "historica", texto: "Dato histórico." }],
    }),
    contexto,
    (campo, regla) => errores.push(regla + " " + campo),
  );
  expect(errores).toEqual(["RE-011 afirmaciones.1.fuentes"]);
});
it.each(portadas.filter((p) => p !== "inicio"))(
  "rechaza el tipo institucional en %s",
  (pagina) => {
    expect(esquemaPortada.safeParse({ ...pieza, pagina }).success).toBe(false);
  },
);
it("rechaza el tipo institucional en comentarios", () => {
  expect(
    esquemaComentario.safeParse({
      ...anexoA,
      secciones: { explicacion: [sitio] },
    }).success,
  ).toBe(false);
});
