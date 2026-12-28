import type { Canon } from "../contratos/canon.ts";
import { fijas, portadas, type Ficha } from "../contratos/ficha.ts";
import {
  claveCapitulo,
  expandirRango,
  formatearOsis,
  libroCanon,
} from "../dominio/osis.ts";
import { coincideCita } from "../dominio/rutas.ts";
import { rutaFicha } from "../dominio/silo.ts";
import { validarOsis, validarRevision, type Informar } from "./reglas.ts";

export function validarFichas(
  canon: Canon,
  entradas: readonly { ficha: Ficha; informar: Informar }[],
  capitulos: ReadonlySet<string>,
  articulos: ReadonlySet<string>,
  informarFalta: Informar,
) {
  const fichas = new Map(entradas.map(({ ficha }) => [ficha.pagina, ficha]));
  const vistos = new Map<string, string>();
  for (const { ficha, informar } of entradas) {
    const { pagina } = ficha;
    function unico(campo: string, valor: string) {
      const clave =
        campo +
        ":" +
        valor.normalize("NFC").toLowerCase().replace(/\s+/gu, " ");
      const otra = vistos.get(clave);
      if (otra)
        informar(campo, "CT-10", "Evita el duplicado con " + otra + ".");
      vistos.set(clave, pagina);
    }
    validarRevision(ficha, informar);
    unico("pagina", pagina);
    unico("titulo", ficha.titulo);
    unico("descripcion", ficha.descripcion);
    if (!fijas.some((p) => p === pagina)) {
      const rango = validarOsis(pagina, "pagina", canon, informar);
      if (!rango) continue;
      const libro = libroCanon(rango.inicio, canon);
      if ("final" in ficha) {
        if (
          formatearOsis(rango) !== pagina ||
          !coincideCita(ficha.final, libro, rango)
        )
          informar(
            "final",
            "CT-10",
            "Usa la cita canónica de " +
              pagina +
              " seguida de dos a cinco palabras.",
          );
        if (
          expandirRango(rango, canon).some(
            (ref) => !capitulos.has(claveCapitulo(ref)),
          )
        )
          informar(
            "pagina",
            "CT-10",
            "Limita la ficha a capítulos con texto cargado.",
          );
      } else if (![...capitulos].some((c) => c.startsWith(pagina + "."))) {
        informar(
          "pagina",
          "CT-10",
          "El libro necesita un capítulo con texto cargado.",
        );
      }
    }
    const url = rutaFicha(ficha, canon, fichas);
    if (url) unico("url", url);
    else informar("pagina", "CT-10", "Añade la ficha del capítulo inicial.");
  }

  const requeridas = new Set([...capitulos, ...articulos]);
  if (capitulos.size || entradas.length) {
    for (const p of portadas) requeridas.add(p);
    for (const c of capitulos) requeridas.add(c.split(".")[0]);
  }
  for (const pagina of requeridas) {
    if (!fichas.has(pagina))
      informarFalta("pagina", "CT-10", "Añade la ficha de " + pagina + ".");
  }
}
