import { dia, hora, lunes, meses, sumar } from "./tiempo.ts";
import type { Env } from "./index.ts";

export const indice = "/agentes/v1/indice.json";
export async function leerIndice(origen: string) {
  const respuesta = await fetch(origen + indice, { redirect: "error" });
  if (!respuesta.ok) throw Error("Índice no disponible");
  return respuesta.json<{ html: string; cita: string; titulo: string }[]>();
}

export async function actualizar(env: Env, ahora: number) {
  const origen = "https://" + env.DOMINIO;
  const entradas = await leerIndice(origen);
  const filas = entradas.map(({ html, cita, titulo }) => {
    const url = new URL(html);
    if (
      url.origin !== origen ||
      html !== origen + url.pathname ||
      !titulo ||
      !cita
    )
      throw Error("Índice inválido");
    return env.DB.prepare(
      `INSERT INTO articulos VALUES(?,?,?,?)
 ON CONFLICT(ruta) DO UPDATE SET cita=excluded.cita,titulo=excluded.titulo`,
    ).bind(url.pathname, cita, titulo, hora(ahora));
  });
  for (let i = 0; i < filas.length; i += 50)
    await env.DB.batch(filas.slice(i, i + 50));
}

// Una transacción por día. La fila de total sirve de comprobante de cierre.
// Si se interrumpe la recuperación, la siguiente ejecución continúa en el hueco.
async function cerrar(db: D1Database, fecha: string, hoy: string) {
  const siguiente = sumar(fecha, 1);
  const rango = " FROM detalle WHERE hora>=? AND hora<?";
  const consultas = [
    db
      .prepare(
        "INSERT OR REPLACE INTO vistas SELECT ?, 'total','',count(*)" + rango,
      )
      .bind(fecha, fecha, siguiente),
    ...["ruta", "procedencia", "dominio", "pais", "aparato", "navegador"].map(
      (campo) =>
        db
          .prepare(
            `INSERT OR REPLACE INTO vistas SELECT ?, '${campo}', ${campo},count(*)${rango} AND ${campo} IS NOT NULL GROUP BY ${campo}`,
          )
          .bind(fecha, fecha, siguiente),
    ),
    db
      .prepare(
        `INSERT OR REPLACE INTO pasos SELECT ?,anterior,ruta,count(*)${rango} AND anterior IS NOT NULL AND anterior<>ruta GROUP BY anterior,ruta`,
      )
      .bind(fecha, fecha, siguiente),
  ];
  const mes = fecha.slice(0, 7) + "-01";
  for (const [tipo, inicio, fin] of [
    ["dia", fecha, siguiente],
    ["semana", lunes(fecha), sumar(lunes(fecha), 7)],
    ["mes", mes, meses(mes, 1)],
  ]) {
    if (fin > hoy || fin !== siguiente) continue;
    consultas.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO personas SELECT ?,?,coalesce(sum(primera_${tipo}),0),coalesce(sum(nueva),0)${rango}`,
        )
        .bind(tipo, inicio, inicio, fin),
    );
  }
  await db.batch(consultas);
}

export async function diaria({ DB: db, DESDE }: Env, ahora: number) {
  const hoy = dia(ahora);
  if (
    !/^\d{4}-\d\d-\d\d$/.test(DESDE) ||
    sumar(DESDE, 0) !== DESDE ||
    DESDE >= hoy
  )
    return;
  const corte = meses(hoy, -13);
  // Antes de purgar, rescatar también el detalle que sobrevivió a una
  // interrupción más larga que el plazo de retención.
  const {
    results: [{ primera }],
  } = await db
    .prepare("SELECT substr(min(hora),1,10) AS primera FROM detalle")
    .all<{ primera: string | null }>();
  const disponible = primera && primera < corte ? primera : corte;
  const primero = DESDE > disponible ? DESDE : disponible;
  const { results } = await db
    .prepare("SELECT dia FROM vistas WHERE dimension='total' AND dia>=?")
    .bind(primero)
    .all<{ dia: string }>();
  const hechos = new Set(results.map((f) => f.dia));
  for (let fecha = primero; fecha < hoy; fecha = sumar(fecha, 1)) {
    if (!hechos.has(fecha) || fecha === sumar(hoy, -1))
      await cerrar(db, fecha, hoy);
  }
  await db.batch([
    db.prepare("DELETE FROM detalle WHERE hora<?").bind(corte),
    db.prepare("DELETE FROM personas WHERE inicio<?").bind(meses(hoy, -25)),
  ]);
}
