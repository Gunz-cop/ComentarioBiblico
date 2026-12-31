import { articulos, cita, datos, rutas, versiculos } from "./paginas.ts";
import {
  claveCapitulo,
  contiene,
  expandirRango,
  formatearOsis,
  parsearOsis,
  type ReferenciaOsis,
} from "./osis.ts";
import { referenciasInversas } from "./referencias.ts";
import { anclaSegmento } from "../contratos/glosas.ts";
import { transliterarPalabra } from "./derivacion/transliteracion.ts";
import type { Comentario } from "../contratos/comentario.ts";
import { construirCuadro } from "./cuadro.ts";
import { anotar } from "./notas.ts";
import { ordenarVersiones } from "./traducciones.ts";

function vecino(ref: ReferenciaOsis, paso: number) {
  const libro = ref.libro;
  const limites = datos.canon.versificacion![libro];
  let capitulo = ref.capitulo!,
    versiculo = ref.versiculo! + paso;
  if (versiculo === 0) {
    capitulo--;
    versiculo = limites[capitulo - 1];
  } else if (versiculo > limites[capitulo - 1]) {
    capitulo++;
    versiculo = 1;
  }
  if (!limites[capitulo - 1]) return;
  return cita(formatearOsis({ libro, capitulo, versiculo }));
}
const inversas = referenciasInversas(
  datos.referencias.filter(({ origen }) => articulos.has(origen)),
);
export function prepararArticulo(pieza: Comentario) {
  const rango = parsearOsis(pieza.ancla, datos.canon);
  const refs = expandirRango(rango, datos.canon);
  const capitulos = [...new Set(refs.map(claveCapitulo))];
  const versos = capitulos.flatMap((id) => {
    const { libro, capitulo } = parsearOsis(id, datos.canon).inicio;
    return versiculos(libro, capitulo!).filter((v) =>
      contiene(rango, { libro, capitulo, versiculo: v.numero }),
    );
  });
  const relacionadas = [...articulos.keys()].filter((id) => {
    const otro = parsearOsis(id, datos.canon);
    return pieza.tipo === "pericopa"
      ? !id.includes("-") && contiene(rango, otro.inicio)
      : id.includes("-") && contiene(otro, rango.inicio);
  });
  const pasaje = new Set([formatearOsis(rango), ...versos.map((v) => v.osis)]);
  const directas = datos.referencias.filter((r) => pasaje.has(r.origen));
  const citado = [...pasaje].flatMap((id) => inversas.get(id) ?? []);
  const palabras = new Map(
    versos.flatMap((v) => {
      if (!v.hebreo) return [];
      const glosas = new Map(
        v.hebreo.glosas.glosas.map((g) => [anclaSegmento(g), g.texto]),
      );
      return v.hebreo.palabras.map(
        (p) =>
          [
            p.idOrigen,
            {
              he: p.superficie.replace(/[\u0591-\u05af]/gu, ""),
              tr: transliterarPalabra(p),
              glosa: p.segmentos
                .map((s) => glosas.get(anclaSegmento(s.procedencia)))
                .join(" "),
            },
          ] as const,
      );
    }),
  );
  const s = pieza.secciones;
  const analisis = (s.palabras ?? []).flatMap((a) => {
    const palabra = palabras.get(a.idOrigen);
    return palabra ? [{ ...a, palabra }] : [];
  });
  const traducciones = (s.traducciones ?? []).map((t) => ({
    // Sin hebreo visible, la sección se lee igual sin su encabezado.
    palabra: palabras.get(t.idOrigen),
    versiones: ordenarVersiones(t, datos.fuentes),
    afirmaciones: t.afirmaciones,
  }));
  const { cuadro, numeradas } = construirCuadro(
    s.otrasLecturas ?? [],
    datos.presentaciones,
  );
  const bloques = [
    ["explicacion", "Explicación", s.explicacion],
    ["preguntas", "Preguntas frecuentes", s.preguntas],
    [
      "traducciones",
      "Por qué tu Biblia dice eso",
      traducciones.flatMap((t) => t.afirmaciones),
    ],
    [
      "palabras",
      "Palabra por palabra",
      analisis.flatMap((a) => a.afirmaciones),
    ],
    ["notas", "Notas lingüísticas", s.notasLinguisticas],
    ["contexto", "Contexto", s.contexto],
    ["sucesos", "Sucesos", s.sucesos],
    ["profecia", "Profecía", s.profecia],
    ["lecturas", "Otras lecturas", s.otrasLecturas],
  ] as const;
  const secciones = bloques.flatMap(([id, titulo, grupo]) =>
    grupo?.length ? [{ id, titulo, grupo }] : [],
  );
  // Las Biblias se leen antes que la explicación de su diferencia.
  const biblias = traducciones.flatMap((t) => t.versiones.map((v) => v.citas));
  const notas = anotar(
    secciones.flatMap((b) =>
      b.id === "traducciones" ? [...biblias, ...b.grupo] : b.grupo,
    ),
  );
  const indice: { id: string; titulo: string }[] = secciones.map(
    ({ id, titulo }) => ({ id, titulo }),
  );
  if (cuadro.length)
    indice.unshift({ id: "cuadro", titulo: "Quién lo lee cómo" });
  if (directas.length || citado.length)
    indice.push({ id: "referencias", titulo: "Referencias cruzadas" });
  if (notas.bibliografia.length)
    indice.push({ id: "fuentes", titulo: "Fuentes" });
  indice.push({ id: "ficha", titulo: "Ficha editorial" });
  return {
    versos,
    palabras,
    capitulos: capitulos.filter((id) => rutas.has(id)),
    anterior: vecino(rango.inicio, -1),
    siguiente: vecino(rango.fin, 1),
    relacionadas,
    directas,
    citado,
    analisis,
    traducciones,
    cuadro,
    numeradas,
    lecturas: s.otrasLecturas ?? [],
    secciones,
    notas,
    indice,
  };
}
