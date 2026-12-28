import { expect, it } from "vitest";
import { esquemaPortada } from "../../src/contratos/portada.ts";
import { fijas } from "../../src/contratos/ficha.ts";
import {
  validarPortada,
  validarRevision,
} from "../../src/validacion/reglas.ts";
import { contexto, fuente, revisada } from "../fixtures/f1a/datos.ts";

const afirmacion = {
  texto: "*Texto* [[ref:Gen.1.1]]",
  subtitulo: "Inicio",
  tipo: "historica",
  fuentes: [{ id: fuente.id, localizador: "p. 1" }],
};
it.each(fijas)("CT-08 protege las afirmaciones de %s", (pagina) => {
  const pieza = esquemaPortada.parse({
    pagina,
    afirmaciones: [afirmacion],
    fuentes: [fuente.id],
    estado: "borrador",
    fechaRevision: null,
    huellaRevisada: null,
    revisadoPor: null,
  });
  expect(esquemaPortada.safeParse({ ...pieza, texto: "plano" }).success).toBe(
    false,
  );
  const aprobada = revisada(pieza);
  for (const cambio of [
    { texto: "otro" },
    { subtitulo: "Otro" },
    { fuentes: [{ id: fuente.id, localizador: "p. 2" }] },
  ]) {
    const errores: string[] = [];
    validarRevision(
      Object.assign({}, aprobada, {
        afirmaciones: [{ ...afirmacion, ...cambio }],
      }),
      (campo) => errores.push(campo),
    );
    expect(errores).toEqual(["huellaRevisada"]);
  }
  for (const [cambio, regla] of [
    [{ fuentes: [] }, "RE-011"],
    [{ texto: "[[ref:Gen.999]]" }, "RD-013"],
    [{ fuentes: [{ id: "inexistente" }] }, "RE-021/RD-013"],
    [{ subtitulo: "<i>" }, "CT-06"],
  ] as const) {
    const errores: string[] = [];
    validarPortada(
      esquemaPortada.parse({
        ...pieza,
        afirmaciones: [{ ...afirmacion, ...cambio }],
      }),
      contexto,
      (_, r) => errores.push(r),
    );
    expect(errores).toContain(regla);
  }
});
