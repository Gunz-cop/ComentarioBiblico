import type { Palabra } from "../../contratos/interlineal.ts";
import clase from "../../../data/morfologia/oshb/clase.json" with { type: "json" };
import tipo from "../../../data/morfologia/oshb/tipo.json" with { type: "json" };
import raiz from "../../../data/morfologia/oshb/raiz.json" with { type: "json" };
import conjugacion from "../../../data/morfologia/oshb/conjugacion.json" with { type: "json" };
import persona from "../../../data/morfologia/oshb/persona.json" with { type: "json" };
import genero from "../../../data/morfologia/oshb/genero.json" with { type: "json" };
import numero from "../../../data/morfologia/oshb/numero.json" with { type: "json" };
import estado from "../../../data/morfologia/oshb/estado.json" with { type: "json" };

function componente(tabla: Record<string, string>, codigo: string) {
  if (!Object.hasOwn(tabla, codigo))
    throw new Error(`Código OSHB sin entrada: «${codigo}».`);
  return tabla[codigo];
}

function describirFlexion(
  nombre: string,
  quien: string,
  generoEs: string,
  numeroEs: string,
  estadoEs = "",
) {
  const numeroAbreviado = numeroEs === "singular" ? "sg" : numeroEs.slice(0, 2);
  const rasgos = [
    quien,
    generoEs && `${generoEs[0]}.`,
    `${numeroAbreviado}.`,
    estadoEs,
  ];
  return `${nombre}, ${rasgos.filter(Boolean).join(" ")}`;
}

export function analizarSegmento(
  etiqueta: string,
  consecutiva = false,
): string {
  const [categoria, segundo, ...rasgos] = etiqueta;
  const nombre = componente(clase, categoria);
  if (categoria === "V") {
    const [forma, ...flexion] = rasgos;
    const verbo = [
      nombre,
      componente(raiz, segundo),
      componente(conjugacion, forma),
    ].join(" ");
    if (forma === "a" || forma === "c") {
      if (flexion.length === 0) return verbo;
    } else if (flexion.length === 3) {
      const participio = forma === "r" || forma === "s";
      const [a, b, c] = flexion;
      const quien = participio ? "" : componente(persona, a);
      const generoEs = componente(genero, participio ? a : b);
      const numeroEs = componente(numero, participio ? b : c);
      const estadoEs = participio ? componente(estado, c) : "";
      return describirFlexion(verbo, quien, generoEs, numeroEs, estadoEs);
    }
  } else {
    const etiquetaTipo = segundo
      ? componente(tipo, categoria + segundo)
      : nombre;
    if (rasgos.length === 0 && /^(?:C|D|Np|Rd?|Sn|T.)$/u.test(etiqueta)) {
      return consecutiva && etiqueta === "C"
        ? `${etiquetaTipo} (waw consecutiva)`
        : etiquetaTipo;
    }
    if (rasgos.length === 3 && /^[ANPS]$/u.test(categoria)) {
      const [a, b, c] = rasgos;
      if (categoria === "A" || categoria === "N") {
        if (!segundo || etiqueta.startsWith("Np"))
          throw new Error(`Tipo OSHB no previsto: «${etiqueta}».`);
        return [
          etiquetaTipo,
          componente(genero, a),
          componente(numero, b),
          componente(estado, c),
        ]
          .filter(Boolean)
          .join(" ");
      }
      if (!segundo || etiqueta.startsWith("Sn"))
        throw new Error(`Tipo OSHB no previsto: «${etiqueta}».`);
      const quien = componente(persona, a);
      const generoEs = componente(genero, b);
      const numeroEs = componente(numero, c);
      if (categoria === "S" || segundo === "p")
        return describirFlexion(etiquetaTipo, quien, generoEs, numeroEs);
      return [etiquetaTipo, quien, generoEs, numeroEs]
        .filter(Boolean)
        .join(" ");
    }
  }
  throw new Error(`Estructura de etiqueta OSHB no prevista: «${etiqueta}».`);
}

export function analizarPalabra(palabra: Palabra): string {
  const etiquetas = palabra.segmentos.map(({ etiqueta }, i) =>
    i === 0 ? etiqueta.valor.replace(/^H/u, "") : etiqueta.valor,
  );
  const texto = etiquetas
    .map((etiqueta, i) =>
      analizarSegmento(etiqueta, /^V.[wq]/u.test(etiquetas[i + 1] ?? "")),
    )
    .join(" + ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
