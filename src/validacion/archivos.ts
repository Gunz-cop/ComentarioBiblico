import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseDocument } from "yaml";
import type { z } from "astro/zod";
import { esquemaCanon, type Canon } from "../contratos/canon.ts";
import { esquemaComentario } from "../contratos/comentario.ts";
import { esquemaFuente, type Fuente } from "../contratos/fuentes.ts";
import { esquemaLexico } from "../contratos/lexico.ts";
import { esquemaReferencia } from "../contratos/referencias.ts";
import {
  validarComentario,
  validarLexico,
  validarReferencia,
  type ContextoValidacion,
  type Hallazgo,
  type Informar,
} from "./reglas.ts";

export function mostrarHallazgo({
  archivo,
  campo,
  regla,
  correccion,
}: Hallazgo) {
  return `${archivo} | ${campo} | ${regla} | ${correccion}`;
}

export function leerEsquema<T>(
  esquema: z.ZodType<T>,
  valor: unknown,
  informar: Informar,
): T | undefined {
  const resultado = esquema.safeParse(valor);
  if (resultado.success) return resultado.data;
  for (const error of resultado.error.issues) {
    informar(
      error.path.join(".") || "$",
      "Esquema Zod",
      `Corrige el campo según su contrato. ${error.message}`,
    );
  }
}

export function leerArchivo(archivo: string): unknown {
  return interpretarArchivo(archivo, readFileSync(archivo, "utf8"));
}

export function interpretarArchivo(archivo: string, texto: string): unknown {
  if (archivo.endsWith(".json")) return JSON.parse(texto) as unknown;
  const documento = parseDocument(texto, { uniqueKeys: true });
  const problema = documento.errors[0] ?? documento.warnings[0];
  if (problema) throw problema;
  return documento.toJS({ maxAliasCount: 0 }) as unknown;
}

function listar(ruta: string): string[] {
  if (!existsSync(ruta)) return [];
  return readdirSync(ruta, { withFileTypes: true })
    .flatMap((entrada) => {
      const archivo = join(ruta, entrada.name);
      if (entrada.isDirectory()) return listar(archivo);
      return entrada.isFile() && /\.(?:json|ya?ml)$/iu.test(entrada.name)
        ? [archivo]
        : [];
    })
    .sort();
}

export function validarRepositorio(
  raiz: string,
  entradas: Omit<ContextoValidacion, "canon" | "fuentes"> &
    Pick<Canon, "versificacion"> = {},
  reemplazo?: { archivo: string; dato: unknown },
) {
  const hallazgos: Hallazgo[] = [];
  const informe =
    (archivo: string): Informar =>
    (campo, regla, correccion) =>
      hallazgos.push({ archivo, campo, regla, correccion });
  function leer<T>(esquema: z.ZodType<T>, archivo: string) {
    const informar = informe(archivo);
    let dato;
    try {
      dato =
        resolve(archivo) === reemplazo?.archivo
          ? reemplazo.dato
          : leerArchivo(archivo);
    } catch (error) {
      informar(
        "$",
        "Formato",
        `Corrige el archivo para que sea legible. ${(error as Error).message}`,
      );
      return;
    }
    return leerEsquema(esquema, dato, informar);
  }

  const libros = leer(esquemaCanon, join(raiz, "data/canon/libros.json")) ?? [];
  const fuentes = new Map<string, Fuente>();
  for (const archivo of listar(join(raiz, "data/fuentes"))) {
    const pieza = leer(esquemaFuente, archivo);
    if (!pieza) continue;
    if (fuentes.has(pieza.id))
      informe(archivo)("id", "RD-021", "Usa un identificador de fuente único.");
    else fuentes.set(pieza.id, pieza);
  }

  const contexto: ContextoValidacion = {
    ...entradas,
    canon: { libros, versificacion: entradas.versificacion },
    fuentes,
  };
  const comentarios = new Map<string, string>();
  for (const archivo of listar(join(raiz, "content/comentarios"))) {
    const pieza = leer(esquemaComentario, archivo);
    if (!pieza) continue;
    const ancla = validarComentario(pieza, contexto, informe(archivo));
    if (!ancla) continue;
    const clave = `${pieza.tipo}:${ancla}`;
    const anterior = comentarios.get(clave);
    if (anterior) {
      informe(archivo)(
        "tipo/ancla",
        "RD-011",
        `Consolida el comentario de tipo «${pieza.tipo}» para ${ancla} en un solo archivo. Coincide con ${anterior}.`,
      );
    } else comentarios.set(clave, archivo);
  }

  const lemas = new Map<string, string>();
  for (const archivo of listar(join(raiz, "data/lexico"))) {
    const pieza = leer(esquemaLexico, archivo);
    if (!pieza) continue;
    const anterior = lemas.get(pieza.lema);
    if (anterior) {
      informe(archivo)(
        "lema",
        "RD-020",
        `Reúne los sentidos del lema «${pieza.lema}» en un solo archivo. Coincide con ${anterior}.`,
      );
    } else lemas.set(pieza.lema, archivo);
    validarLexico(pieza, contexto, informe(archivo));
  }
  for (const archivo of listar(join(raiz, "data/referencias"))) {
    const pieza = leer(esquemaReferencia, archivo);
    if (pieza) validarReferencia(pieza, contexto, informe(archivo));
  }
  return hallazgos;
}
