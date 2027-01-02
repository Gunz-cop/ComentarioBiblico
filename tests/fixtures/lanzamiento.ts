import { readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { esquemaFuente } from "../../src/contratos/fuentes.ts";
import { esquemaFicha } from "../../src/contratos/ficha.ts";
import { esquemaPortada } from "../../src/contratos/portada.ts";
import { esquemaComentario } from "../../src/contratos/comentario.ts";
import { esquemaGlosas } from "../../src/contratos/glosas.ts";
import { leerArchivo } from "../../src/validacion/archivos.ts";
import { fuente, revisada } from "./f1a/datos.ts";

const articulos = ["Gen.1.1", "Gen.1.2", "Gen.1.3", "Gen.1.4", "Gen.1.5"];
const textos = [
  "inicio",
  "antiguo",
  "metodologia",
  "fuentes",
  "acercaDe",
  "privacidad",
];
const fichas = ["Gen", "Gen.1", ...articulos, ...textos];

export async function prepararLanzamiento(
  raiz: string,
  estado: "aprobado" | "publicado",
) {
  const guardar = (archivo: string, dato: unknown) =>
    writeFile(archivo, JSON.stringify(dato));
  for (const nombre of await readdir(join(raiz, "data/fuentes"))) {
    const archivo = join(raiz, "data/fuentes", nombre);
    await guardar(archivo, {
      ...esquemaFuente.parse(leerArchivo(archivo)),
      verificadaPor: fuente.verificadaPor,
      fechaVerificacion: fuente.fechaVerificacion,
    });
  }
  for (const pagina of fichas) {
    const archivo = join(raiz, "content/fichas", pagina + ".json");
    await guardar(
      archivo,
      revisada(esquemaFicha.parse(leerArchivo(archivo)), estado),
    );
  }
  for (const pagina of textos) {
    const archivo = join(raiz, "content/portadas", pagina + ".json");
    await guardar(
      archivo,
      revisada(
        esquemaPortada.parse(
          pagina === "privacidad"
            ? { ...(leerArchivo(archivo) as object), buzonComprobado: true }
            : leerArchivo(archivo),
        ),
        estado,
      ),
    );
  }
  for (const ruta of [
    "libro.yaml",
    "1/capitulo.yaml",
    ...articulos.map((_, i) => `1/versiculos/${i + 1}.yaml`),
  ]) {
    const archivo = join(raiz, "content/comentarios/genesis", ruta);
    await guardar(
      archivo,
      revisada(esquemaComentario.parse(leerArchivo(archivo)), estado),
    );
  }
  for (let v = 1; v <= 31; v++) {
    const archivo = join(raiz, "content/glosas/Gen.1." + v + ".json");
    await guardar(
      archivo,
      revisada(esquemaGlosas.parse(leerArchivo(archivo)), estado),
    );
  }
}
