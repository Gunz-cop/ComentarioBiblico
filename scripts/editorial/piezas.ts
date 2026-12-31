import { esquemaPortada } from "../../src/contratos/portada.ts";
import { relative, sep } from "node:path";
import { parseArgs } from "node:util";
import { esquemaFicha } from "../../src/contratos/ficha.ts";
import { esquemaComentario } from "../../src/contratos/comentario.ts";
import { esquemaGlosas } from "../../src/contratos/glosas.ts";
import { esquemaLexico } from "../../src/contratos/lexico.ts";
import { huella } from "../../src/dominio/huella.ts";
import { ejecutar, fechaLocal, preparar } from "./lote.ts";

function esquemaPieza(archivo: string) {
  const ruta = relative(process.cwd(), archivo).split(sep).join("/");
  const esquema =
    ruta.startsWith("content/portadas/") && /\.(?:json|ya?ml)$/u.test(ruta)
      ? esquemaPortada
      : ruta.startsWith("content/fichas/") && /\.(?:json|ya?ml)$/u.test(ruta)
        ? esquemaFicha
        : ruta.startsWith("content/comentarios/") && /\.ya?ml$/u.test(ruta)
          ? esquemaComentario
          : ruta.startsWith("data/lexico/") && /\.(?:json|ya?ml)$/u.test(ruta)
            ? esquemaLexico
            : ruta.startsWith("content/glosas/") &&
                /\.(?:json|ya?ml)$/u.test(ruta)
              ? esquemaGlosas
              : undefined;
  if (!esquema)
    throw new Error(
      "Selecciona un texto de portada, una ficha, un comentario YAML, una entrada de léxico o un conjunto de glosas.",
    );

  return esquema;
}

export function cambiarEstado(orden: "aprobar" | "publicar") {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      insumos: { type: "string" },
      ...(orden === "aprobar" ? { revisor: { type: "string" as const } } : {}),
    },
  });
  const revisor =
    typeof values.revisor === "string" ? values.revisor.trim() : undefined;
  if (!positionals.length || (orden === "aprobar" && !revisor))
    throw new Error(
      `Usa npm run editorial:${orden} -- <archivo> ...${orden === "aprobar" ? " --revisor «Nombre de quien revisó»" : ""}.`,
    );
  const fecha = fechaLocal();
  const cambios = positionals.map((ruta) =>
    preparar(ruta, (archivo, dato) => {
      const pieza = esquemaPieza(archivo).parse(dato);
      if (orden === "publicar") {
        if (pieza.estado !== "aprobado")
          throw new Error(
            `${ruta}: solo se publican piezas en estado aprobado.`,
          );
        return { estado: "publicado" };
      }
      if (pieza.estado !== "borrador")
        throw new Error(
          `${ruta}: devuelve la pieza a borrador antes de registrar una nueva revisión.`,
        );
      return {
        estado: "aprobado",
        revisadoPor: revisor,
        fechaRevision: fecha,
        huellaRevisada: huella(pieza),
      };
    }),
  );
  ejecutar(cambios, values.insumos);
  console.log(
    orden === "aprobar"
      ? "Revisión registrada."
      : "Estado actualizado a publicado.",
  );
}
