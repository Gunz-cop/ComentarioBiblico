// Texto RV1909 de cualquier pasaje de la Biblia, para comprobar referencias.
// Uso: node .agents/skills/references/scripts/pasaje.ts Ps.19.1 Ezek.1.22-26
import { readFileSync } from "node:fs";
import type { Canon } from "../../../../src/contratos/canon.ts";
import {
  esquemaEdicion,
  textoVisible,
} from "../../../../src/contratos/texto.ts";
import { leerArchivo } from "../../../../src/validacion/archivos.ts";

const libros = leerArchivo("data/canon/libros.json") as Canon["libros"];
const edicion = esquemaEdicion.parse(
  leerArchivo("data/ediciones/rv1909/meta.json"),
);
const xml = readFileSync(
  "data/ediciones/rv1909/original/spa-rv1909.usfx.xml",
  "utf8",
);
// El XML trae los 66 libros en el orden del canon.
const partes = xml.split(/<book id="[^"]+"/u).slice(1);

let falta = false;
for (const cita of process.argv.slice(2)) {
  const [, osis, capitulo, desde, hasta] =
    cita.match(/^(\w+)\.(\d+)\.(\d+)(?:-(?:\w+\.\d+\.)?(\d+))?$/u) ?? [];
  const libro = libros.find((l) => l.osis === osis);
  if (!libro) {
    console.error(`No entiendo «${cita}». Ejemplo: Gen.1.6 o Gen.1.6-8.`);
    falta = true;
    continue;
  }
  const texto = partes[libro.orden - 1]
    .split(`<c id="${capitulo}"`)[1]
    ?.split("<c id=")[0];
  for (let v = Number(desde); v <= Number(hasta ?? desde); v++) {
    const crudo = texto?.match(
      new RegExp(`<v id="${v}"[^>]*/>([\\s\\S]*?)<ve ?/>`, "u"),
    )?.[1];
    falta ||= !crudo;
    const limpio = crudo
      ?.replace(/<f\b[\s\S]*?<\/f>|<p>|<\/p>/gu, " ")
      .replace(/<[^>]+>/gu, "")
      .replace(/\s+/gu, " ")
      .trim();
    console.log(
      `${libro.nombre} ${capitulo}:${v}. ${
        limpio
          ? textoVisible(
              { osis: "Gen.1.1", textoOriginal: limpio },
              edicion.politicaOrtografica.filter((c) => !c.versiculos),
            )
          : "NO EXISTE en la RV1909"
      }`,
    );
  }
}
if (falta) process.exitCode = 1;
