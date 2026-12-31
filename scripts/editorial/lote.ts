import {
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { parseDocument } from "yaml";
import {
  interpretarArchivo,
  mostrarHallazgo,
  validarRepositorio,
} from "../../src/validacion/archivos.ts";
import { leerInsumos } from "../../src/validacion/insumos.ts";

export function fechaLocal() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Costa_Rica",
  }).format(new Date());
}

export function preparar(
  ruta: string,
  transformar: (archivo: string, dato: unknown) => Record<string, unknown>,
) {
  const archivo = realpathSync(ruta);
  const original = readFileSync(archivo, "utf8");
  const dato = interpretarArchivo(archivo, original);
  const campos = transformar(archivo, dato);
  let contenido: string;
  if (archivo.endsWith(".json")) {
    contenido =
      JSON.stringify({ ...(dato as object), ...campos }, null, 2) + "\n";
  } else {
    const texto =
      campos.estado === "aprobado"
        ? original.replace(
            /^#[^\n]*Pendiente de revisión humana\.?[ \t]*\r?\n/u,
            "",
          )
        : original;
    const documento = parseDocument(texto);
    for (const [campo, valor] of Object.entries(campos))
      documento.set(campo, valor);
    contenido = documento.toString({ lineWidth: 0 });
  }
  return {
    archivo,
    original,
    contenido,
    dato: interpretarArchivo(archivo, contenido),
    temporal: archivo + "." + process.pid + ".tmp",
  };
}

type Cambio = ReturnType<typeof preparar>;

export function ejecutar(cambios: Cambio[], insumos?: string) {
  if (new Set(cambios.map((c) => c.archivo)).size !== cambios.length)
    throw new Error("No repitas archivos en el lote.");
  const errores = validarRepositorio(".", leerInsumos(insumos), cambios);
  if (errores.length) throw new Error(errores.map(mostrarHallazgo).join("\n"));

  // Prepara todo antes del primer reemplazo y conserva los originales para deshacerlo.
  const temporales: string[] = [];
  const escritos: Cambio[] = [];
  try {
    for (const { temporal, contenido } of cambios) {
      writeFileSync(temporal, contenido, { flag: "wx" });
      temporales.push(temporal);
    }
    for (const { archivo, original } of cambios)
      if (readFileSync(archivo, "utf8") !== original)
        throw new Error(`${archivo} cambió durante la validación.`);
    for (const cambio of cambios) {
      renameSync(cambio.temporal, cambio.archivo);
      escritos.push(cambio);
    }
  } catch (error) {
    for (const { archivo, original } of escritos)
      writeFileSync(archivo, original);
    throw error;
  } finally {
    for (const ruta of temporales) rmSync(ruta, { force: true });
  }
}

export function ejecutarOrden(orden: () => void) {
  try {
    orden();
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
