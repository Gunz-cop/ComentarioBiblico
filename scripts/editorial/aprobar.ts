import { esquemaPortada } from "../../src/contratos/portada.ts";
import {
  readFileSync,
  realpathSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { relative, sep } from "node:path";
import { parseArgs } from "node:util";
import { parseDocument } from "yaml";
import { esquemaFicha } from "../../src/contratos/ficha.ts";
import { esquemaComentario } from "../../src/contratos/comentario.ts";
import { esquemaGlosas } from "../../src/contratos/glosas.ts";
import { esquemaLexico } from "../../src/contratos/lexico.ts";
import { huella } from "../../src/dominio/huella.ts";
import {
  interpretarArchivo,
  mostrarHallazgo,
  validarRepositorio,
} from "../../src/validacion/archivos.ts";

import { leerInsumos } from "../../src/validacion/insumos.ts";

function aprobar() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { revisor: { type: "string" }, insumos: { type: "string" } },
  });
  const revisor = values.revisor?.trim();
  if (positionals.length !== 1 || !revisor) {
    throw new Error(
      "Usa npm run editorial:aprobar -- <archivo> --revisor «Nombre de quien revisó».",
    );
  }
  const archivo = realpathSync(positionals[0]);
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

  const original = readFileSync(archivo, "utf8");
  const resultado = esquema.safeParse(interpretarArchivo(archivo, original));
  if (!resultado.success)
    throw new Error(
      `${ruta} | $ | Esquema Zod | Corrige la pieza. ${resultado.error.message}`,
    );
  if (resultado.data.estado !== "borrador") {
    throw new Error(
      "Devuelve la pieza a borrador antes de registrar una nueva revisión.",
    );
  }
  const metadatos = {
    estado: "aprobado" as const,
    revisadoPor: revisor,
    fechaRevision: new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Costa_Rica",
    }).format(new Date()),
    huellaRevisada: huella(resultado.data),
  };
  const hallazgos = validarRepositorio(".", leerInsumos(values.insumos), {
    archivo,
    dato: { ...resultado.data, ...metadatos },
  });
  if (hallazgos.length)
    throw new Error(hallazgos.map(mostrarHallazgo).join("\n"));

  let contenido;
  if (archivo.endsWith(".json")) {
    contenido =
      JSON.stringify({ ...resultado.data, ...metadatos }, null, 2) + "\n";
  } else {
    const documento = parseDocument(original);
    for (const [campo, valor] of Object.entries(metadatos))
      documento.set(campo, valor);
    contenido = documento.toString({ lineWidth: 0 });
  }
  const temporal = `${archivo}.${process.pid}.tmp`;
  writeFileSync(temporal, contenido, { flag: "wx" });
  try {
    if (readFileSync(archivo, "utf8") !== original)
      throw new Error(
        "El archivo cambió durante la revisión. Vuelve a validar la pieza.",
      );
    renameSync(temporal, archivo);
  } catch (error) {
    unlinkSync(temporal);
    throw error;
  }
  console.log(`Revisión registrada en ${ruta}.`);
}

try {
  aprobar();
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
