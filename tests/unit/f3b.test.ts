import { expect, it } from "vitest";
import { esquemaPortada } from "../../src/contratos/portada.ts";
import { portadas } from "../../src/contratos/ficha.ts";
import { validarRevision } from "../../src/validacion/reglas.ts";
import { fuente, revisada } from "../fixtures/f1a/datos.ts";

it.each(portadas)("CT-08 protege el texto y las fuentes de %s", (pagina) => {
  const pieza = esquemaPortada.parse({
    pagina,
    texto: "CENTINELA",
    fuentes: [fuente.id],
    estado: "borrador",
    fechaRevision: null,
    huellaRevisada: null,
    revisadoPor: null,
  });
  for (const fuentes of [[], [fuente.id, fuente.id]])
    expect(esquemaPortada.safeParse({ ...pieza, fuentes }).success).toBe(false);
  const aprobada = revisada(pieza);
  const errores: string[] = [];
  for (const cambio of [{ texto: "CAMBIO" }, { fuentes: ["otra"] }])
    validarRevision({ ...aprobada, ...cambio }, (campo) => errores.push(campo));
  expect(errores).toEqual(["huellaRevisada", "huellaRevisada"]);
});
