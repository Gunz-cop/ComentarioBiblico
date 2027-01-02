import type { Env } from "./index.ts";
import { dia, hora, lunes, meses, sumar } from "./tiempo.ts";

type Fila = { valor: string; total: number };
type Personas = { total: number; nuevas: number };
export type Punto = {
  fecha: string;
  vistas?: number;
  llegadas?: number;
  media?: number;
};

export async function datos({ DB, DESDE }: Env, ahora: number) {
  const hoy = dia(ahora),
    ayer = sumar(hoy, -1),
    semana = lunes(hoy),
    mes = hoy.slice(0, 7) + "-01",
    hasta = hora(ahora);
  async function filas<T>(sql: string, ...params: string[]) {
    const stmt = DB.prepare(sql);
    return (await (params.length ? stmt.bind(...params) : stmt).all<T>())
      .results;
  }
  // El mismo comprobante de cierre gobierna series, desgloses y fichas.
  const cierre =
    "SELECT dia FROM vistas WHERE dimension='total' AND dia>=? AND dia<?";
  const totales = await filas<{ dia: string; total: number; interno: number }>(
    `
 SELECT v.dia,v.total,coalesce(i.total,0) interno FROM vistas v
 LEFT JOIN vistas i ON i.dia=v.dia AND i.dimension='procedencia' AND i.valor='interno'
 WHERE v.dimension='total' AND v.dia>=? AND v.dia<?
 UNION ALL SELECT ?,count(*),count(*) FILTER(WHERE procedencia='interno')
 FROM detalle WHERE hora>=? AND hora<=?`,
    DESDE,
    hoy,
    hoy,
    hoy,
    hasta,
  );
  const vistas = new Map<string, number>(),
    llegadas = new Map<string, number>();
  for (const f of totales)
    if (f.dia >= DESDE) {
      vistas.set(f.dia, f.total);
      llegadas.set(f.dia, f.total - f.interno);
    }
  function suma(inicio: string, fin: string, mapa = vistas) {
    let total = 0,
      faltan = 0,
      hay = false;
    for (let d = inicio; d <= fin; d = sumar(d, 1)) {
      const n = mapa.get(d);
      if (n === undefined) faltan++;
      else {
        total += n;
        hay = true;
      }
    }
    return { total: hay ? total : undefined, faltan };
  }
  function serie(inicio: string, fin: string): Punto[] {
    const puntos: Punto[] = [];
    for (let fecha = inicio; fecha <= fin; fecha = sumar(fecha, 1)) {
      const media = suma(sumar(fecha, -6), fecha);
      puntos.push({
        fecha,
        vistas: vistas.get(fecha),
        llegadas: llegadas.get(fecha),
        media: fecha < hoy && !media.faltan ? media.total! / 7 : undefined,
      });
    }
    return puntos;
  }
  async function base(inicio: string, fin: string) {
    if (!vistas.has(fin) || inicio < DESDE) return;
    const previos = suma(inicio, sumar(fin, -1));
    if (previos.faltan) return;
    const [parcial] = await filas<{ n: number }>(
      "SELECT count(*) n FROM detalle WHERE hora>=? AND hora<=?",
      fin,
      fin + hasta.slice(10),
    );
    return (previos.total ?? 0) + parcial.n;
  }
  async function personas(
    periodo: "dia" | "semana" | "mes",
    inicio: string,
    fin: string,
  ) {
    if (inicio < DESDE || suma(inicio, fin).faltan) return;
    if (fin < hoy)
      return (
        await filas<Personas>(
          "SELECT total,nuevas FROM personas WHERE periodo=? AND inicio=?",
          periodo,
          inicio,
        )
      )[0];
    return (
      await filas<Personas>(
        `SELECT coalesce(sum(primera_${periodo}),0) total,coalesce(sum(nueva),0) nuevas FROM detalle WHERE hora>=? AND hora<=?`,
        inicio,
        hasta,
      )
    )[0];
  }
  async function articulos() {
    return filas<{
      ruta: string;
      titulo: string;
      cita: string;
      primera: string;
      total: number;
    }>(
      `
 WITH por_ruta AS (
 SELECT valor ruta,sum(total) n FROM vistas WHERE dimension='ruta' AND dia IN (${cierre}) GROUP BY valor
 UNION ALL SELECT ruta,count(*) FROM detalle WHERE hora>=? AND hora<=? GROUP BY ruta)
 SELECT a.ruta,a.cita,a.titulo,a.primera,coalesce(sum(p.n),0) total FROM articulos a
 LEFT JOIN por_ruta p ON a.ruta=p.ruta GROUP BY a.ruta ORDER BY total DESC,a.cita`,
      DESDE,
      hoy,
      hoy,
      hasta,
    );
  }
  async function desglose(
    campo:
      "procedencia" | "pais" | "aparato" | "navegador" | "dominio" | "ruta",
    inicio: string,
    fin: string,
    ruta?: string,
  ) {
    const desde = inicio < DESDE ? DESDE : inicio;
    if (ruta && desde < meses(hoy, -13)) return;
    const vivo = `SELECT ${campo} valor,count(*) n FROM detalle WHERE hora>=? AND hora<=? AND ${campo} IS NOT NULL`;
    if (ruta)
      return filas<Fila>(
        `SELECT valor,n total FROM (${vivo} AND ruta=? AND
 (hora>=? OR substr(hora,1,10) IN (${cierre})) GROUP BY 1) ORDER BY total DESC`,
        desde,
        fin < hoy ? fin + "T23:59:59" : hasta,
        ruta,
        hoy,
        desde,
        hoy,
      );
    return filas<Fila>(
      `SELECT valor,sum(n) total FROM (
 SELECT valor,total n FROM vistas WHERE dimension=? AND dia IN (${cierre})
 UNION ALL ${vivo} GROUP BY 1) GROUP BY valor ORDER BY total DESC`,
      campo,
      desde,
      sumar(fin, 1),
      hoy,
      fin < hoy ? fin : hasta,
    );
  }
  async function ficha(ruta: string, inicio: string, fin: string) {
    const desde = inicio < DESDE ? DESDE : inicio;
    const limite = fin < hoy ? sumar(fin, 1) : hoy;
    const [cerradas] = await filas<{ base: number; finales: number }>(
      `WITH dias AS (${cierre})
 SELECT (SELECT sum(total) FROM vistas WHERE dimension='ruta' AND valor=? AND dia IN dias) base,
 (SELECT sum(total) FROM finales WHERE ruta=? AND dia IN dias) finales`,
      desde,
      limite,
      ruta,
      ruta,
    );
    const pasos = await filas<Fila>(
      `SELECT hasta valor,sum(total) total FROM pasos WHERE desde=? AND dia IN (${cierre}) GROUP BY hasta ORDER BY total DESC`,
      ruta,
      desde,
      limite,
    );
    const ia = await filas<Fila>(
      `SELECT programa valor,sum(total) total FROM lecturas WHERE ruta=? AND programa NOT IN ('buscador','desconocido') AND (dia IN (${cierre}) OR dia=?) GROUP BY programa ORDER BY total DESC`,
      "/agentes" + ruta + "index.md",
      desde,
      limite,
      fin === hoy ? hoy : "",
    );
    const [actual] = await filas<{ n: number }>(
      "SELECT count(*) n FROM detalle WHERE ruta=? AND hora>=? AND hora<=?",
      ruta,
      hoy,
      hasta,
    );
    return {
      base: cerradas.base ?? 0,
      finales: cerradas.finales ?? 0,
      pasos,
      ia,
      total: (cerradas.base ?? 0) + (fin === hoy ? actual.n : 0),
    };
  }
  return {
    hoy,
    ayer,
    semana,
    mes,
    vistas,
    llegadas,
    suma,
    serie,
    base,
    personas,
    articulos,
    desglose,
    ficha,
  };
}
export type Datos = Awaited<ReturnType<typeof datos>>;
