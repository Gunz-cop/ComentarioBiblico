import { esquemaPortada, type Portada } from "../contratos/portada.ts";
import type { GlosasVersiculo } from "../contratos/glosas.ts";
import type { Comentario } from "../contratos/comentario.ts";
import { esquemaFicha, type Ficha } from "../contratos/ficha.ts";
import {
  claveCapitulo,
  expandirRango,
  formatearOsis,
  parsearOsis,
} from "../dominio/osis.ts";
import { validarFichas } from "./silo.ts";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { parseDocument } from "yaml";
import type { z } from "astro/zod";
import {
  esquemaCanon,
  esquemaVersificacion,
  type Canon,
} from "../contratos/canon.ts";
import { esquemaComentario } from "../contratos/comentario.ts";
import { esquemaFuente, type Fuente } from "../contratos/fuentes.ts";
import { esquemaGlosas } from "../contratos/glosas.ts";
import {
  esquemaInterlineal,
  idLemaLexico,
  type Palabra,
} from "../contratos/interlineal.ts";
import {
  esquemaEdicion,
  esquemaProcedencia,
  esquemaVersiculoTexto,
  textoVisible,
} from "../contratos/texto.ts";
import { esquemaLexico, type EntradaLexico } from "../contratos/lexico.ts";
import { esquemaReferencia } from "../contratos/referencias.ts";
import { analizarPalabra } from "../dominio/derivacion/morfologia.ts";
import { transliterarPalabra } from "../dominio/derivacion/transliteracion.ts";
import { grafiasAntiguas } from "./ortografia.ts";
import { leerPresentaciones, TABLA_PRESENTACIONES } from "./presentaciones.ts";
import {
  validarPortada,
  validarComentario,
  validarGlosas,
  validarOsis,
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
  ...args: Parameters<typeof cargarRepositorio>
) {
  return cargarRepositorio(...args).hallazgos;
}

type Reemplazo = { archivo: string; dato: unknown };

export function cargarRepositorio(
  raiz: string,
  entradas: Omit<ContextoValidacion, "canon" | "fuentes"> &
    Pick<Canon, "versificacion"> & { exigirCorteF2b?: boolean } = {},
  reemplazo: Reemplazo | Reemplazo[] = [],
) {
  const cambios = new Map(
    (Array.isArray(reemplazo) ? reemplazo : [reemplazo]).map(
      ({ archivo, dato }) => [archivo, dato],
    ),
  );
  const hallazgos: Hallazgo[] = [];
  const informe =
    (archivo: string): Informar =>
    (campo, regla, correccion) =>
      hallazgos.push({ archivo, campo, regla, correccion });
  function leer<T>(esquema: z.ZodType<T>, archivo: string) {
    const informar = informe(archivo);
    let dato;
    try {
      const ruta = resolve(archivo);
      dato = cambios.has(ruta) ? cambios.get(ruta) : leerArchivo(archivo);
      cambios.delete(ruta);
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

  const archivoVersificacion = join(raiz, "data/canon/versificacion/mvp.json");
  const versificacion = existsSync(archivoVersificacion)
    ? leer(esquemaVersificacion, archivoVersificacion)
    : undefined;
  const canon = {
    libros,
    versificacion: entradas.versificacion ?? versificacion,
  };
  const lectura = new Map<string, string>();
  const redaccion = new Map<string, Comentario | Portada>();
  const glosas = new Map<string, GlosasVersiculo>();
  let biblia: z.infer<typeof esquemaEdicion> | undefined;
  let original: z.infer<typeof esquemaProcedencia> | undefined;
  const textos = new Map(entradas.textos);
  const capitulos = new Set<string>();
  const ediciones = new Set<string>();
  for (const archivo of listar(join(raiz, "data/ediciones")).filter(
    (ruta) => basename(ruta) === "meta.json",
  )) {
    const edicion = leer(esquemaEdicion, archivo);
    if (!edicion) continue;
    const informar = informe(archivo);
    if (ediciones.has(edicion.id))
      informar("id", "CT-04", "Usa un ID de edición único.");
    ediciones.add(edicion.id);
    edicion.politicaOrtografica.forEach(({ versiculos }, i) => {
      versiculos?.forEach((ref, j) =>
        validarOsis(
          ref,
          `politicaOrtografica.${i}.versiculos.${j}`,
          canon,
          informar,
        ),
      );
    });
    const vistos = new Set<string>();
    for (const ruta of listar(join(dirname(archivo), "texto"))) {
      const versiculo = leer(esquemaVersiculoTexto, ruta);
      if (!versiculo) continue;
      const rango = validarOsis(versiculo.osis, "osis", canon, informe(ruta));
      if (rango && edicion.id === "rv1909")
        capitulos.add(claveCapitulo(rango.inicio));
      if (vistos.has(versiculo.osis))
        informe(ruta)(
          "osis",
          "CT-04",
          "Usa un archivo por versículo y edición.",
        );
      vistos.add(versiculo.osis);
      // El contexto editorial acepta varios testimonios del mismo versículo.
      textos.set(
        `${versiculo.osis} (${edicion.id}, original)`,
        versiculo.textoOriginal,
      );
      const visible = textoVisible(versiculo, edicion.politicaOrtografica);
      textos.set(`${versiculo.osis} (${edicion.id}, visible)`, visible);
      if (edicion.id === "rv1909") {
        biblia = edicion;
        lectura.set(versiculo.osis, visible);
        for (const grafia of grafiasAntiguas(visible)) {
          informe(ruta)(
            "textoVisible",
            "CT-04",
            `Revisa la grafía «${grafia}» en politicaOrtografica.`,
          );
        }
      }
    }
  }

  const interlineales = new Map<
    string,
    { palabras: Palabra[]; archivo: string }
  >();
  const palabrasOrigen = new Map<string, string>();
  const registroLemas = new Set(entradas.lemas);
  const directorioOshb = join(raiz, "data/original/oshb");
  const archivosInterlineales = listar(join(directorioOshb, "normalizado"));
  if (archivosInterlineales.length) {
    const meta = join(directorioOshb, "meta.json");
    if (existsSync(meta)) original = leer(esquemaProcedencia, meta);
    else
      informe(meta)("$", "RL-001", "Registra la procedencia del corpus OSHB.");
  }
  for (const archivo of archivosInterlineales) {
    const palabras = leer(esquemaInterlineal, archivo);
    if (!palabras) continue;
    const { osis } = palabras[0];
    const informar = informe(archivo);
    validarOsis(osis, "osis", canon, informar);
    if (interlineales.has(osis))
      informar(
        "osis",
        "CT-05",
        "Reúne el interlineal del versículo en un solo archivo.",
      );
    else interlineales.set(osis, { palabras, archivo });
    for (const [i, palabra] of palabras.entries()) {
      if (palabrasOrigen.has(palabra.idOrigen))
        informar(`${i}.idOrigen`, "RD-001", "Usa un ID de origen único.");
      palabrasOrigen.set(palabra.idOrigen, osis);
      for (const [regla, derivar] of [
        ["CT-05", transliterarPalabra],
        ["CA-03", analizarPalabra],
      ] as const) {
        try {
          if (!derivar(palabra)) throw new Error("La derivación está vacía.");
        } catch (error) {
          informar(
            `${i} (${palabra.idOrigen})`,
            regla,
            (error as Error).message,
          );
        }
      }
      for (const segmento of palabra.segmentos) {
        if ("lema" in segmento && segmento.lema)
          registroLemas.add(idLemaLexico(segmento.lema));
      }
    }
  }

  const tabla = join(raiz, TABLA_PRESENTACIONES);
  const presentaciones = leerPresentaciones(tabla, informe(tabla));
  const contexto: ContextoValidacion = {
    ...entradas,
    presentaciones,
    palabrasOrigen,
    canon,
    textos,
    lemas: registroLemas,
    fuentes,
  };
  const articulos = new Set<string>();
  const publicados = new Map<string, string>();
  const comentarios = new Map<string, string>();
  for (const archivo of listar(join(raiz, "content/comentarios"))) {
    const pieza = leer(esquemaComentario, archivo);
    if (!pieza) continue;
    const ancla = validarComentario(pieza, contexto, informe(archivo));
    if (!ancla) continue;
    if (pieza.tipo === "versiculo" || pieza.tipo === "pericopa")
      articulos.add(ancla);
    if (pieza.tipo === "pericopa" && pieza.estado === "publicado") {
      const rango = parsearOsis(ancla, canon);
      for (const ref of expandirRango(rango, canon)) {
        const osis = formatearOsis(ref);
        const otra = publicados.get(osis);
        if (otra) {
          informe(archivo)(
            "ancla",
            "CT-10",
            `Evita el solapamiento con ${otra} en ${osis}.`,
          );
          break;
        }
        publicados.set(osis, archivo);
      }
    }
    redaccion.set(ancla, pieza);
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

  for (const archivo of listar(join(raiz, "content/portadas"))) {
    const pieza = leer(esquemaPortada, archivo);
    if (!pieza) continue;
    const informar = informe(archivo);
    if (redaccion.has(pieza.pagina))
      informar("pagina", "CT-08", "Usa una sola pieza por portada.");
    validarPortada(pieza, contexto, informar);
    redaccion.set(pieza.pagina, pieza);
  }
  const carpeta = join(raiz, "content/fichas");
  const fichas: { ficha: Ficha; informar: Informar }[] = [];
  for (const archivo of listar(carpeta)) {
    const ficha = leer(esquemaFicha, archivo);
    if (ficha) fichas.push({ ficha, informar: informe(archivo) });
  }
  validarFichas(canon, fichas, capitulos, articulos, informe(carpeta));

  const lemas = new Map<string, { pieza: EntradaLexico; archivo: string }>();
  for (const archivo of listar(join(raiz, "data/lexico"))) {
    const pieza = leer(esquemaLexico, archivo);
    if (!pieza) continue;
    const anterior = lemas.get(pieza.lema);
    if (anterior) {
      informe(archivo)(
        "lema",
        "RD-020",
        `Reúne los sentidos del lema «${pieza.lema}» en un solo archivo. Coincide con ${anterior.archivo}.`,
      );
    } else lemas.set(pieza.lema, { pieza, archivo });
    validarLexico(pieza, contexto, informe(archivo));
  }
  for (const { palabras, archivo } of interlineales.values()) {
    for (const [i, palabra] of palabras.entries()) {
      for (const [j, segmento] of palabra.segmentos.entries()) {
        if (
          "lema" in segmento &&
          segmento.lema &&
          !lemas.has(idLemaLexico(segmento.lema))
        ) {
          informe(archivo)(
            `${i}.segmentos.${j}.lema`,
            "RD-013",
            `Registra la entrada del lema «${segmento.lema}».`,
          );
        }
      }
    }
  }

  const corteF2b = entradas.exigirCorteF2b
    ? new Set(
        [31, 25, 24, 26, 32].flatMap((versiculos, c) =>
          Array.from({ length: versiculos }, (_, i) => `Gen.${c + 1}.${i + 1}`),
        ),
      )
    : new Set<string>();

  for (const archivo of listar(join(raiz, "content/glosas"))) {
    const pieza = leer(esquemaGlosas, archivo);
    if (!pieza) continue;
    const informar = informe(archivo);
    validarOsis(pieza.osis, "osis", canon, informar);
    if (glosas.has(pieza.osis))
      informar(
        "osis",
        "CT-08",
        "Reúne las glosas en un solo archivo por versículo.",
      );
    glosas.set(pieza.osis, pieza);
    validarGlosas(
      pieza,
      interlineales.get(pieza.osis)?.palabras,
      lemas,
      informar,
      entradas.exigirCorteF2b,
    );
  }
  for (const osis of corteF2b) {
    if (!glosas.has(osis))
      informe(join(raiz, "content/glosas", `${osis}.json`))(
        "glosas",
        "CT-08",
        "Registra las glosas de todos los segmentos del versículo.",
      );
  }
  const referencias = [];
  for (const archivo of listar(join(raiz, "data/referencias"))) {
    const pieza = leer(esquemaReferencia, archivo);
    if (pieza) {
      referencias.push(pieza);
      validarReferencia(pieza, contexto, informe(archivo));
    }
  }
  for (const ruta of cambios.keys())
    informe(ruta)(
      "$",
      "Archivo",
      "Selecciona un archivo del repositorio que se pueda validar.",
    );
  return {
    hallazgos,
    canon,
    lectura,
    biblia,
    original,
    glosas,
    interlineales,
    redaccion,
    lemas,
    referencias,
    fuentes,
    presentaciones,
    fichas: fichas.map(({ ficha }) => ficha),
  };
}
