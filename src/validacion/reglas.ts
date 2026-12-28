import type { Portada } from "../contratos/portada.ts";
import { anclaSegmento, type GlosasVersiculo } from "../contratos/glosas.ts";
import { idLemaLexico, type Palabra } from "../contratos/interlineal.ts";
import type { Canon } from "../contratos/canon.ts";
import type { Comentario } from "../contratos/comentario.ts";
import type { Fuente } from "../contratos/fuentes.ts";
import type { EntradaLexico } from "../contratos/lexico.ts";
import type { ReferenciaCruzada } from "../contratos/referencias.ts";
import { analizarEnLinea } from "../dominio/en-linea.ts";
import { huella, type Revision } from "../dominio/huella.ts";
import {
  contiene,
  expandirRango,
  formatearOsis,
  parsearOsis,
} from "../dominio/osis.ts";

export interface Hallazgo {
  archivo: string;
  campo: string;
  regla: string;
  correccion: string;
}
export type Informar = (
  campo: string,
  regla: string,
  correccion: string,
) => void;

export interface ContextoValidacion {
  canon: Canon;
  fuentes: ReadonlyMap<string, Fuente>;
  lemas?: ReadonlySet<string>;
  textos?: ReadonlyMap<string, string>;
  palabrasOrigen?: ReadonlyMap<string, string>;
  formulasProhibidas?: readonly string[];
}
const formulas = ["algunos dicen", "se dice", "hay quienes"];
const palabras = (texto: string) =>
  texto
    .normalize("NFC")
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

function ventanas(texto: string, umbral = 8) {
  const lista = palabras(texto);
  return Array.from(
    { length: Math.max(0, lista.length - umbral + 1) },
    (_, i) => lista.slice(i, i + umbral).join(" "),
  );
}
export function incrustaTexto(
  afirmacion: string,
  versiculo: string,
  umbral = 8,
) {
  const segmentos = new Set(ventanas(afirmacion, umbral));
  return ventanas(versiculo, umbral).some((fragmento) =>
    segmentos.has(fragmento),
  );
}

export function validarOsis(
  valor: string,
  campo: string,
  canon: Canon,
  informar: Informar,
) {
  try {
    const rango = parsearOsis(valor, canon);
    // Comprueba también los límites de los capítulos intermedios.
    expandirRango(rango, canon);
    return rango;
  } catch (error) {
    informar(campo, "RD-013", (error as Error).message);
  }
}

export function fuente(
  id: string,
  campo: string,
  contexto: ContextoValidacion,
  informar: Informar,
  revisada = false,
) {
  const entrada = contexto.fuentes.get(id);
  if (!entrada)
    informar(
      campo,
      "RE-021/RD-013",
      `Registra la fuente «${id}» o corrige su identificador.`,
    );
  else if (revisada && !entrada.verificadaPor) {
    informar(
      campo,
      "RE-021",
      `Registra quién verificó la fuente «${id}» antes de aprobar la pieza.`,
    );
  }
}

export function validarRevision(pieza: Revision & object, informar: Informar) {
  if (pieza.estado === "borrador") return;
  if (!pieza.revisadoPor?.trim())
    informar(
      "revisadoPor",
      "RE-052",
      "Registra el nombre de quien revisó la pieza.",
    );
  if (!pieza.fechaRevision)
    informar(
      "fechaRevision",
      "RE-052",
      "Registra la fecha de revisión en formato AAAA-MM-DD.",
    );
  if (pieza.huellaRevisada !== huella(pieza)) {
    informar(
      "huellaRevisada",
      "RE-051",
      "Devuelve la pieza a borrador y registra una nueva revisión humana.",
    );
  }
}

export function validarComentario(
  pieza: Comentario,
  contexto: ContextoValidacion,
  informar: Informar,
) {
  const ancla = validarOsis(pieza.ancla, "ancla", contexto.canon, informar);
  if (ancla) {
    const { inicio, fin } = ancla;
    const nivel = inicio.versiculo
      ? "versiculo"
      : inicio.capitulo
        ? "capitulo"
        : "libro";
    const individual = formatearOsis(inicio) === formatearOsis(fin);
    if (
      pieza.tipo === "pericopa"
        ? nivel !== "versiculo" || individual
        : nivel !== pieza.tipo || !individual
    ) {
      informar(
        "ancla",
        "RD-011",
        "Usa un ancla OSIS del mismo nivel que el comentario, o un pasaje para perícopas.",
      );
    }
  }

  const { palabras: entradas = [], ...secciones } = pieza.secciones;
  const grupos = Object.entries(secciones);
  for (const [i, entrada] of entradas.entries()) {
    const osis = contexto.palabrasOrigen?.get(entrada.idOrigen);
    const origen =
      osis &&
      validarOsis(
        osis,
        "secciones.palabras." + i + ".idOrigen",
        contexto.canon,
        informar,
      );
    if (!origen || !ancla?.inicio.versiculo || !contiene(ancla, origen.inicio))
      informar(
        `secciones.palabras.${i}.idOrigen`,
        "CT-06",
        "Elige una palabra del versículo o rango del artículo.",
      );
    grupos.push([`palabras.${i}.afirmaciones`, entrada.afirmaciones]);
  }
  validarAfirmaciones(
    pieza,
    grupos.map(([nombre, items]) => ["secciones." + nombre, items]),
    contexto,
    informar,
  );
  return ancla && formatearOsis(ancla);
}

export function validarPortada(
  pieza: Portada,
  contexto: ContextoValidacion,
  informar: Informar,
) {
  validarAfirmaciones(
    pieza,
    [["afirmaciones", pieza.afirmaciones]],
    contexto,
    informar,
  );
}
function validarAfirmaciones(
  pieza: Comentario | Portada,
  grupos: [string, Portada["afirmaciones"] | undefined][],
  contexto: ContextoValidacion,
  informar: Informar,
) {
  const ids = new Set<string>();
  // RD-010: calcula las ventanas de cada versículo una vez por pieza.
  const pasajes = Array.from(
    contexto.textos ?? [],
    ([ref, texto]) => [ref, ventanas(texto)] as const,
  );
  for (const [seccion, afirmaciones] of grupos) {
    for (const [indice, afirmacion] of (afirmaciones ?? []).entries()) {
      const campo = `${seccion}.${indice}`;
      if (
        afirmacion.tipo !== "institucional" &&
        !afirmacion.fuentes?.length &&
        (afirmacion.tipo !== "literaria" || !afirmacion.refs?.length)
      ) {
        informar(
          `${campo}.fuentes`,
          "RE-011",
          "Cita una fuente registrada o añade una referencia OSIS si la afirmación es literaria.",
        );
      }
      const prohibida = (texto: string) =>
        (contexto.formulasProhibidas ?? formulas).some((formula) =>
          ` ${palabras(texto).join(" ")} `.includes(
            ` ${palabras(formula).join(" ")} `,
          ),
        );
      if (
        (afirmacion.tipo === "interpretativa" && !afirmacion.atribucion) ||
        prohibida(afirmacion.atribucion ?? "")
      ) {
        informar(
          `${campo}.atribucion`,
          "RE-013",
          "Identifica a una persona, obra o tradición concreta.",
        );
      }
      afirmacion.fuentes?.forEach(({ id }, i) => {
        ids.add(id);
        fuente(
          id,
          `${campo}.fuentes.${i}.id`,
          contexto,
          informar,
          pieza.estado !== "borrador",
        );
      });
      afirmacion.refs?.forEach((ref, i) =>
        validarOsis(ref, `${campo}.refs.${i}`, contexto.canon, informar),
      );

      for (const nombre of ["texto", "subtitulo"] as const) {
        let texto = afirmacion[nombre];
        if (!texto) continue;
        try {
          const fragmentos = analizarEnLinea(texto);
          for (const fragmento of fragmentos) {
            if (fragmento.tipo === "ref")
              validarOsis(
                fragmento.texto,
                `${campo}.${nombre}`,
                contexto.canon,
                informar,
              );
          }
          texto = fragmentos.map((fragmento) => fragmento.texto).join("");
        } catch (error) {
          informar(`${campo}.${nombre}`, "CT-06", (error as Error).message);
        }
        const esPregunta =
          seccion === "secciones.preguntas" && nombre === "subtitulo";
        if (!esPregunta && prohibida(texto))
          informar(
            `${campo}.${nombre}`,
            "RE-013",
            "Sustituye la fórmula vaga por una atribución concreta.",
          );
        const segmentos = new Set(ventanas(texto));
        for (const [referencia, fragmentos] of pasajes) {
          if (fragmentos.some((f) => segmentos.has(f))) {
            informar(
              `${campo}.${nombre}`,
              "RD-010",
              `Reformula la cita extensa y referencia ${referencia} por OSIS.`,
            );
          }
        }
      }
    }
  }
  if (
    ids.size !== pieza.fuentes.length ||
    pieza.fuentes.some((id) => !ids.has(id)) ||
    new Set(pieza.fuentes).size !== pieza.fuentes.length
  ) {
    informar(
      "fuentes",
      "RD-012",
      "Lista la unión de las fuentes de las afirmaciones sin duplicados.",
    );
  }
  validarRevision(pieza, informar);
}
export function validarLexico(
  pieza: EntradaLexico,
  contexto: ContextoValidacion,
  informar: Informar,
) {
  if (!contexto.lemas?.has(pieza.lema)) {
    informar(
      "lema",
      "RD-013",
      "Proporciona un identificador existente en el registro de lemas.",
    );
  }
  const sentidos = new Set<string>();
  pieza.sentidos.forEach(({ id, fuentes }, i) => {
    if (sentidos.has(id))
      informar(
        `sentidos.${i}.id`,
        "RD-020",
        "Usa un identificador de sentido único para este lema.",
      );
    sentidos.add(id);
    fuentes.forEach((idFuente, j) =>
      fuente(
        idFuente,
        `sentidos.${i}.fuentes.${j}`,
        contexto,
        informar,
        pieza.estado !== "borrador",
      ),
    );
  });
  validarRevision(pieza, informar);
}

export function validarReferencia(
  directa: ReferenciaCruzada,
  contexto: ContextoValidacion,
  informar: Informar,
) {
  validarOsis(directa.origen, "origen", contexto.canon, informar);
  validarOsis(directa.destino, "destino", contexto.canon, informar);
  directa.fuentes?.forEach((id, i) =>
    fuente(id, `fuentes.${i}`, contexto, informar),
  );
}

export function validarGlosas(
  pieza: GlosasVersiculo,
  palabras: readonly Palabra[] | undefined,
  lemas: ReadonlyMap<string, { pieza: EntradaLexico }>,
  informar: Informar,
  exigirCompleta = false,
) {
  validarRevision(pieza, informar);
  if (!palabras) {
    informar("osis", "RD-013", "Registra el interlineal del versículo.");
    return;
  }
  const segmentos = new Map(
    palabras.flatMap(({ segmentos }) =>
      segmentos.map(
        (segmento) => [anclaSegmento(segmento.procedencia), segmento] as const,
      ),
    ),
  );
  pieza.glosas.forEach((glosa, indice) => {
    const campo = `glosas.${indice}`;
    const segmento = segmentos.get(anclaSegmento(glosa));
    if (!segmento) {
      informar(
        campo,
        "RD-013",
        "Usa el ID de origen y el índice de un segmento de este versículo.",
      );
      return;
    }
    segmentos.delete(anclaSegmento(glosa));
    const lema = "lema" in segmento ? segmento.lema : undefined;
    const sentido =
      lema &&
      lemas
        .get(idLemaLexico(lema))
        ?.pieza.sentidos.find(({ id }) => id === glosa.sentido);
    if (lema ? !sentido : glosa.sentido !== undefined)
      informar(
        `${campo}.sentido`,
        "RD-020",
        lema
          ? "Vincula la glosa con un sentido del lema del segmento."
          : "Reserva el sentido para segmentos con lema.",
      );
    if (
      glosa.tipo === "traduccion" &&
      sentido &&
      glosa.texto !== sentido.glosa &&
      !glosa.flexion &&
      !glosa.desvio
    )
      informar(
        `${campo}.desvio`,
        "RD-020",
        "Justifica el desvío respecto de la glosa del sentido.",
      );
  });
  if ((exigirCompleta || pieza.estado !== "borrador") && segmentos.size)
    informar(
      "glosas",
      "CT-08",
      "Completa las glosas de todos los segmentos del versículo.",
    );
}
