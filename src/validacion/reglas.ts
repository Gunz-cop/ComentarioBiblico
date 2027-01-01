import type { Portada } from "../contratos/portada.ts";
import { anclaSegmento, type GlosasVersiculo } from "../contratos/glosas.ts";
import { idLemaLexico, type Palabra } from "../contratos/interlineal.ts";
import type { Canon } from "../contratos/canon.ts";
import type { Comentario, Lectura } from "../contratos/comentario.ts";
import type { Presentaciones } from "../contratos/presentaciones.ts";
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
  presentaciones?: Presentaciones;
}
const formulas = ["algunos dicen", "se dice", "hay quienes"];
// Una expresión en discusión, nunca el versículo de una Biblia con derechos.
const MAXIMO_EXPRESION = 6;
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
  else if (revisada && (!entrada.verificadaPor || !entrada.fechaVerificacion)) {
    informar(
      campo,
      "RE-021",
      `Registra quién verificó la fuente «${id}» y la fecha antes de aprobar la pieza.`,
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

  const {
    palabras: entradas = [],
    traducciones = [],
    ...secciones
  } = pieza.secciones;
  const grupos: [string, Portada["afirmaciones"] | undefined][] =
    Object.entries(secciones);
  for (const [seccion, lista] of [
    ["palabras", entradas],
    ["traducciones", traducciones],
  ] as const)
    for (const [i, entrada] of lista.entries()) {
      const campo = `secciones.${seccion}.${i}.idOrigen`;
      const osis = contexto.palabrasOrigen?.get(entrada.idOrigen);
      const origen = osis && validarOsis(osis, campo, contexto.canon, informar);
      if (
        !origen ||
        !ancla?.inicio.versiculo ||
        !contiene(ancla, origen.inicio)
      )
        informar(
          campo,
          "CT-06",
          "Elige una palabra del versículo o rango del artículo.",
        );
      grupos.push([`${seccion}.${i}.afirmaciones`, entrada.afirmaciones]);
    }
  const biblias = traducciones.flatMap(({ versiones }, i) =>
    versiones.flatMap((version, j) =>
      version.biblias.map(
        ({ id }, k) =>
          [
            `secciones.traducciones.${i}.versiones.${j}.biblias.${k}.id`,
            id,
          ] as const,
      ),
    ),
  );
  validarVersiones(traducciones, biblias, contexto, informar);
  validarLecturas(pieza, contexto, informar);
  validarAfirmaciones(
    pieza,
    grupos.map(([nombre, items]) => ["secciones." + nombre, items]),
    contexto,
    informar,
    biblias,
  );
  return ancla && formatearOsis(ancla);
}

/** «Por qué tu Biblia dice eso»: solo la expresión, con Biblia y año. */
function validarVersiones(
  traducciones: NonNullable<Comentario["secciones"]["traducciones"]>,
  biblias: readonly (readonly [campo: string, id: string])[],
  contexto: ContextoValidacion,
  informar: Informar,
) {
  traducciones.forEach(({ versiones }, i) => {
    const vistas = new Set<string>();
    versiones.forEach(({ expresion }, j) => {
      const campo = `secciones.traducciones.${i}.versiones.${j}.expresion`;
      const lista = palabras(expresion);
      if (!lista.length || lista.length > MAXIMO_EXPRESION)
        informar(
          campo,
          "CT-06",
          `Cita solo la palabra o expresión en discusión, hasta ${MAXIMO_EXPRESION} palabras.`,
        );
      const clave = lista.join(" ");
      if (vistas.has(clave))
        informar(
          campo,
          "CT-06",
          "Reúne en una sola entrada las Biblias que dicen lo mismo.",
        );
      vistas.add(clave);
    });
  });
  const citadas = new Set<string>();
  for (const [campo, id] of biblias) {
    const biblia = contexto.fuentes.get(id);
    if (biblia && (biblia.tipo !== "edicion-del-texto" || !biblia.nombreCorto))
      informar(
        campo,
        "CT-07",
        "Cita una edición del texto con «nombreCorto» en su registro.",
      );
    if (citadas.has(id))
      informar(campo, "CT-06", "Cita cada Biblia en una sola expresión.");
    citadas.add(id);
  }
}

/** «Quién lo lee cómo» sale de estos datos. */
function validarLecturas(
  pieza: Comentario,
  contexto: ContextoValidacion,
  informar: Informar,
) {
  const lecturas: readonly Lectura[] = pieza.secciones.otrasLecturas ?? [];
  const conAutores = new Map<string, number>();
  const cerradas = new Set<string>();
  let anterior: string | undefined;
  for (const [i, lectura] of lecturas.entries()) {
    const { pregunta, subtitulo, autores, atribucion = "" } = lectura;
    const campo = `secciones.otrasLecturas.${i}`;
    if (pregunta !== anterior && anterior) cerradas.add(anterior);
    anterior = pregunta;
    if (pregunta) {
      if (pieza.tipo === "libro" || pieza.tipo === "capitulo")
        informar(
          `${campo}.pregunta`,
          "CT-06",
          "Usa el cuadro de lecturas solo en un versículo o pasaje.",
        );
      if (!subtitulo)
        informar(
          `${campo}.subtitulo`,
          "CT-06",
          "Resume en el subtítulo la respuesta a la pregunta.",
        );
      if (cerradas.has(pregunta))
        informar(
          `${campo}.pregunta`,
          "CT-06",
          "Escribe seguidas las lecturas que responden a la misma pregunta.",
        );
      conAutores.set(
        pregunta,
        (conAutores.get(pregunta) ?? 0) + (autores ? 1 : 0),
      );
    } else if (autores)
      informar(
        `${campo}.pregunta`,
        "CT-06",
        "Escribe la pregunta que responden estos autores.",
      );
    autores?.forEach((nombre, j) => {
      const ruta = `${campo}.autores.${j}`;
      if (autores.indexOf(nombre) !== j)
        informar(ruta, "CT-06", "Nombra a cada autor una sola vez.");
      if (!atribucion.includes(nombre))
        informar(
          ruta,
          "RE-013",
          `Nombra a «${nombre}» también en la atribución.`,
        );
      const fila = contexto.presentaciones?.get(nombre);
      if (!fila)
        informar(
          ruta,
          "RE-040",
          `Propón la fila de «${nombre}» en la tabla de presentaciones o usa su nombre tal como figura allí.`,
        );
      else if (
        pieza.estado !== "borrador" &&
        (fila.pendiente || !fila.tradicion)
      )
        informar(
          ruta,
          "RE-040",
          `El propietario aún no aprobó la presentación y la tradición de «${nombre}».`,
        );
    });
  }
  for (const [pregunta, total] of conAutores)
    if (total < 2)
      informar(
        "secciones.otrasLecturas",
        "CT-06",
        `«${pregunta}» necesita al menos dos lecturas con autores. Si solo hay una, escríbela sin pregunta.`,
      );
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
  biblias: readonly (readonly [campo: string, id: string])[] = [],
) {
  const ids = new Set<string>();
  for (const [campo, id] of biblias) {
    ids.add(id);
    fuente(id, campo, contexto, informar, pieza.estado !== "borrador");
  }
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

      // Solo las lecturas traen pregunta. En las demás queda sin definir.
      const {
        texto: cuerpo,
        subtitulo,
        pregunta,
      } = afirmacion as Pick<Lectura, "texto" | "subtitulo" | "pregunta">;
      for (const [nombre, valor] of [
        ["texto", cuerpo],
        ["subtitulo", subtitulo],
        ["pregunta", pregunta],
      ] as const) {
        let texto = valor;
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
          nombre === "pregunta" ||
          (seccion === "secciones.preguntas" && nombre === "subtitulo");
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
      "Lista la unión de las fuentes citadas en las secciones sin duplicados.",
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
