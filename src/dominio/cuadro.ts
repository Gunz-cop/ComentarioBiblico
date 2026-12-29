import type { Lectura } from "../contratos/comentario.ts";
import type { Presentaciones, Tradicion } from "../contratos/presentaciones.ts";

export interface LecturaNumerada {
  id: string;
  numero: number;
  titulo: string;
  autores: { nombre: string; tradicion?: Tradicion }[];
}
export interface PreguntaCuadro {
  pregunta: string;
  lecturas: LecturaNumerada[];
}

/**
 * «Quién lo lee cómo»: sale entero de «Otras lecturas» y de la tabla de
 * presentaciones. Cada pregunta numera las lecturas que alguien sigue.
 */
export function construirCuadro(
  lecturas: readonly Lectura[],
  presentaciones: Presentaciones,
) {
  const preguntas = new Map<string, LecturaNumerada[]>();
  const numeradas = new Map<Lectura, LecturaNumerada>();
  for (const lectura of lecturas) {
    const { pregunta, subtitulo, autores } = lectura;
    if (!pregunta || !subtitulo || !autores) continue;
    const grupo = preguntas.get(pregunta) ?? [];
    preguntas.set(pregunta, grupo);
    const numero = grupo.length + 1;
    const fila = {
      id: `lectura-${preguntas.size}-${numero}`,
      numero,
      titulo: subtitulo,
      autores: autores.map((nombre) => ({
        nombre,
        tradicion: presentaciones.get(nombre)?.tradicion,
      })),
    };
    grupo.push(fila);
    numeradas.set(lectura, fila);
  }
  const cuadro: PreguntaCuadro[] = Array.from(
    preguntas,
    ([pregunta, filas]) => ({ pregunta, lecturas: filas }),
  );
  return { cuadro, numeradas };
}

/** Reúne las lecturas seguidas que responden a la misma pregunta. */
export function agruparLecturas(lecturas: readonly Lectura[]) {
  const grupos: { pregunta?: string; lecturas: Lectura[] }[] = [];
  for (const lectura of lecturas) {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.pregunta === lectura.pregunta)
      ultimo.lecturas.push(lectura);
    else grupos.push({ pregunta: lectura.pregunta, lecturas: [lectura] });
  }
  return grupos;
}
