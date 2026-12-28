// Ficha hebrea de un versículo, sacada de los datos del repo y nunca de memoria.
// Uso: node .agents/skills/references/scripts/hebreo.ts Gen.1.6 [--biblia ruta/morphhb/wlc]
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { importar } from "../../../../scripts/importar/importacion.ts";
import {
  esquemaGlosas,
  type GlosasVersiculo,
} from "../../../../src/contratos/glosas.ts";
import { idLemaLexico } from "../../../../src/contratos/interlineal.ts";
import {
  esquemaEdicion,
  textoVisible,
} from "../../../../src/contratos/texto.ts";
import { analizarPalabra } from "../../../../src/dominio/derivacion/morfologia.ts";
import {
  transliterarPalabra,
  transliterarVersiculo,
} from "../../../../src/dominio/derivacion/transliteracion.ts";
import { leerArchivo } from "../../../../src/validacion/archivos.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { biblia: { type: "string" } },
});
const osis = positionals[0];
const { textos, hebreo } = importar(".");
const palabras = hebreo.get(osis);
const texto = textos.find((t) => t.osis === osis);
if (!palabras || !texto) {
  console.error(
    "Indica un versículo de Génesis 1-5, por ejemplo Gen.1.6, desde la raíz del repo.",
  );
  process.exit(1);
}

// Dónde sale cada lema. Los XML de OSHB marcan prefijos con «/»: «c/559».
function contar(xml: string, lugares: Map<string, string[]>) {
  let actual = "";
  for (const [, verso, lema] of xml.matchAll(
    /<verse osisID="([^"]+)"|<w lemma="([^"]+)"/gu,
  )) {
    if (verso) actual = verso;
    else
      for (const parte of new Set(lema.split("/").map(idLemaLexico)))
        if (/^\d/u.test(parte))
          lugares.set(parte, [...(lugares.get(parte) ?? []), actual]);
  }
  return lugares;
}
const genesis = contar(
  readFileSync("data/original/oshb/wlc/Gen.xml", "utf8"),
  new Map(),
);
const biblia = new Map<string, string[]>();
if (values.biblia)
  for (const archivo of readdirSync(values.biblia).filter(
    (a) => a.endsWith(".xml") && a !== "VerseMap.xml",
  ))
    contar(readFileSync(join(values.biblia, archivo), "utf8"), biblia);

const rutaGlosas = `content/glosas/${osis}.json`;
const glosas: GlosasVersiculo | undefined = existsSync(rutaGlosas)
  ? esquemaGlosas.parse(leerArchivo(rutaGlosas))
  : undefined;
const edicion = esquemaEdicion.parse(
  leerArchivo("data/ediciones/rv1909/meta.json"),
);
const importado = existsSync(`data/original/oshb/normalizado/${osis}.json`);

console.log(`# Hebreo de ${osis}

- RV1909 en pantalla: ${textoVisible(texto, edicion.politicaOrtografica)}
- Transliteración: ${transliterarVersiculo(palabras)}
- Palabras hebreas: ${palabras.length}
- Interlineal en el repo: ${importado ? "sí" : "NO. El artículo no puede analizar palabras hasta importarlo."}
- Glosas en el repo: ${glosas ? "sí" : "NO"}

| ID | Hebreo | Transliteración | Glosa | Análisis | Lema | Léxico |
|---|---|---|---|---|---|---|`);
const lemas = new Set<string>();
for (const p of palabras) {
  const propios = p.segmentos.flatMap((s) =>
    "lema" in s && s.lema ? [idLemaLexico(s.lema)] : [],
  );
  for (const lema of propios) lemas.add(lema);
  const lexico = propios.map((lema) =>
    existsSync(`data/lexico/${lema.replace(" ", "-")}.json`) ? "sí" : "NO",
  );
  const glosa = glosas?.glosas
    .filter((g) => g.idPalabra === p.idOrigen)
    .map((g) => g.texto)
    .join(" ");
  console.log(
    `| ${p.idOrigen} | ${p.superficie.replace(/[\u0591-\u05af]/gu, "")} | ${transliterarPalabra(p)} | ${glosa ?? "falta"} | ${analizarPalabra(p)} | ${propios.join(", ")} | ${lexico.join(", ")} |`,
  );
}

console.log(
  "\n## Dónde sale cada lema (palabras de OSHB, una por aparición)\n",
);
const capitulo = osis.split(".").slice(0, 2).join(".") + ".";
for (const lema of lemas) {
  const lugares = genesis.get(lema) ?? [];
  const enCapitulo = lugares.filter((l) => l.startsWith(capitulo));
  const total = biblia.get(lema);
  console.log(
    `- ${lema}: ${enCapitulo.length} en el capítulo (${enCapitulo.join(", ")}), ${lugares.length} en Génesis${total ? `, ${total.length} en la Biblia hebrea${total.length <= 40 ? ` (${total.join(", ")})` : ""}` : ""}.`,
  );
}
