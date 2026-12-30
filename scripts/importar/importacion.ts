import { createHash } from "node:crypto";
import {
  existsSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { format } from "prettier";
import { esquemaCanon } from "../../src/contratos/canon.ts";
import { esquemaParche } from "../../src/contratos/parches.ts";
import {
  esquemaEdicion,
  esquemaProcedencia,
} from "../../src/contratos/texto.ts";
import { leerArchivo } from "../../src/validacion/archivos.ts";
import { aplicarParches, importarOshb } from "./oshb.ts";
import { importarRv1909 } from "./rv1909.ts";

const oshb = "data/original/oshb";
const rv1909 = "data/ediciones/rv1909";
const versificacion = "data/canon/versificacion/mvp.json";
const carpetas = [`${oshb}/normalizado`, `${rv1909}/texto`];
const originales = {
  oshb: `${oshb}/wlc/Gen.xml`,
  rv1909: `${rv1909}/original/spa-rv1909.usfx.xml`,
};

export function leerOriginal(archivo: string, sha256?: string) {
  const bytes = readFileSync(archivo);
  if (!sha256 || createHash("sha256").update(bytes).digest("hex") !== sha256)
    throw new Error(`SHA-256 inesperado: ${archivo}.`);
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function archivos(raiz: string, carpeta: string) {
  return readdirSync(join(raiz, carpeta), { withFileTypes: true }).sort(
    (a, b) => (a.name < b.name ? -1 : Number(a.name > b.name)),
  );
}

export function cargarParches(raiz: string) {
  const carpeta = `${oshb}/parches`;
  return archivos(raiz, carpeta).map((entrada) => {
    const ruta = join(raiz, carpeta, entrada.name);
    if (!entrada.isFile() || !entrada.name.endsWith(".yaml"))
      throw new Error(`Archivo de parche no previsto: ${ruta}.`);
    return esquemaParche.parse(leerArchivo(ruta));
  });
}

export function importar(raiz: string) {
  const procedencia = esquemaProcedencia.parse(
    leerArchivo(join(raiz, oshb, "meta.json")),
  );
  const edicion = esquemaEdicion.parse(
    leerArchivo(join(raiz, rv1909, "meta.json")),
  );
  const hebreoXml = leerOriginal(
    join(raiz, originales.oshb),
    procedencia.sha256,
  );
  const rvXml = leerOriginal(
    join(raiz, originales.rv1909),
    edicion.procedencia.sha256,
  );

  const canon = esquemaCanon.parse(
    leerArchivo(join(raiz, "data/canon/libros.json")),
  );
  const rv = importarRv1909(rvXml, canon);
  const hebreo = importarOshb(hebreoXml);
  if (
    hebreo.size !== rv.textos.length ||
    rv.textos.some(({ osis }) => !hebreo.has(osis)) ||
    [...hebreo.values()].reduce(
      (total, palabras) => total + palabras.length,
      0,
    ) !== 1815
  )
    throw new Error("El corte hebreo difiere de INV-001.");

  aplicarParches(hebreo, cargarParches(raiz));
  return { ...rv, hebreo };
}

export async function generar(raiz: string, comprobar: boolean) {
  const corpus = importar(raiz);
  const datos = new Map<string, unknown>([
    [versificacion, corpus.versificacion],
  ]);
  for (const texto of corpus.textos) {
    const osis = texto.osis;
    datos.set(`${rv1909}/texto/${osis}.json`, texto);
    if (/^Gen\.[1-4]\.\d+$/u.test(osis))
      datos.set(`${oshb}/normalizado/${osis}.json`, corpus.hebreo.get(osis));
  }

  const salidas = await Promise.all(
    [...datos].map(
      async ([ruta, dato]) =>
        [
          ruta,
          await format(JSON.stringify(dato, null, 2), { parser: "json" }),
        ] as const,
    ),
  );
  const sobrantes = carpetas.flatMap((carpeta) =>
    archivos(raiz, carpeta)
      .map(({ name }) => join(carpeta, name))
      .filter((ruta) => !datos.has(ruta)),
  );
  if (comprobar) {
    const diferencias = salidas.filter(([ruta, esperado]) => {
      const destino = join(raiz, ruta);
      return (
        !existsSync(destino) ||
        !readFileSync(destino).equals(Buffer.from(esperado))
      );
    });
    const errores = [
      ...diferencias.map(([ruta]) => `Falta o difiere: ${ruta}`),
      ...sobrantes.map((ruta) => `Archivo generado sobrante: ${ruta}`),
    ];
    if (errores.length) throw new Error(errores.join("\n"));
  } else {
    // Las carpetas son exclusivamente de salida. Solo se retiran archivos de datos.
    for (const ruta of sobrantes) {
      if (!/^Gen\.\d+\.\d+\.json$/u.test(ruta.slice(dirname(ruta).length + 1)))
        throw new Error(`Archivo ajeno en la carpeta de salida: ${ruta}.`);
    }
    for (const [ruta, contenido] of salidas)
      writeFileSync(join(raiz, ruta), contenido);
    for (const ruta of sobrantes) rmSync(join(raiz, ruta));
  }
  return {
    textos: corpus.textos.length,
    interlineales: datos.size - 1 - corpus.textos.length,
  };
}
