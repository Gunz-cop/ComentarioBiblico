import type { Env } from "./index.ts";
import { datos, type Datos } from "./datos.ts";
import { dia, sumar, meses } from "./tiempo.ts";
import { publicar } from "./publicar.ts";
import {
  escapar as e,
  fecha,
  num,
  cambio,
  nd,
  csv,
  grafica,
} from "./formato.ts";
import { css, js } from "./recursos.ts";

const rutas = new Map([
  ["/", "Escritorio"],
  ["/visitas", "Visitas"],
  ["/articulos", "Artículos"],
  ["/ajustes", "Ajustes"],
]);
const ayuda = (texto: string) =>
  `<details><summary>¿Cómo se calcula?</summary>${texto}</details>`;
const falta = (n: number) =>
  n
    ? `<small>${n === 1 ? "falta 1 día" : "faltan " + n + " días"}</small>`
    : "";
const cifra = (n?: number) =>
  `<strong class="${n == null ? "" : "cifra"}">${num(n)}</strong>`;
const fila = (nombre: string, n?: number) =>
  `<div class="fila"><span>${e(nombre)}</span><b>${num(n)}</b></div>`;
const buscar = `<label>Buscar <input type="search" placeholder="Filtrar resultados"></label><output></output>`;
function marco(ruta: string, contenido: string, hoy: string) {
  const titulo = rutas.get(ruta);
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${titulo} · Panel</title><link rel="stylesheet" href="/panel.css"><script defer src="/panel.js"></script></head>
 <body><header><div class="marca"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 5Q9 4 14 8Q19 4 25 5V22Q19 21 14 25Q9 21 3 22ZM14 8V25"/></svg>Comentario Bíblico</div><nav>${[...rutas].map(([url, n]) => `<a href="${url}" ${url === ruta ? 'aria-current="page"' : ""}>${n}</a>`).join("")}</nav></header>
 <main><div class="fila"><h1>${titulo}</h1><small>${fecha(hoy)} · CR</small></div>${contenido}</main></body></html>`;
}

async function escritorio(d: Datos, desde: string) {
  const { hoy, ayer, semana, mes, vistas } = d;
  const anterior = sumar(ayer, -7);
  const mesPrevio = meses(hoy, -1);
  const baseMes =
    mesPrevio.slice(8) === hoy.slice(8)
      ? await d.base(meses(mes, -1), mesPrevio)
      : undefined;
  function tarjeta(
    titulo: string,
    inicio: string,
    fin: string,
    antes: number | undefined,
    contra: string,
  ) {
    const { total, faltan } = d.suma(inicio, fin);
    const puntos = d.serie(inicio === fin ? sumar(fin, -6) : inicio, fin);
    const max = Math.max(1, ...puntos.map((p) => p.vistas ?? 0));
    return `<section><h2>${titulo}</h2>${cifra(total)}${falta(faltan)}
 <b>${cambio(total, faltan ? undefined : antes)}</b><small>${contra}</small>
 <svg class="mini" viewBox="0 0 ${puntos.length * 10} 32" preserveAspectRatio="none" aria-hidden="true">${puntos.map(({ vistas: v }, i) => (v == null ? "" : `<rect x="${i * 10 + 1}" y="${32 - (32 * v) / max}" width="8" height="${(32 * v) / max}" rx="1"/>`)).join("")}</svg></section>`;
  }
  const fallos = d.suma(desde, ayer).faltan;
  const sin = (await d.articulos()).filter((a) => !a.total);
  return `<h2>Vistas</h2><div class="tarjetas">
 ${tarjeta("Hoy", hoy, hoy, await d.base(ayer, ayer), "Ayer a esta hora")}
 ${tarjeta("Ayer", ayer, ayer, vistas.get(anterior), "Hace una semana")}
 ${tarjeta("Esta semana", semana, hoy, await d.base(sumar(semana, -7), sumar(hoy, -7)), "Semana anterior")}
 ${tarjeta("Este mes", mes, hoy, baseMes, "Mes anterior")}</div>
 <section><h2>Te toca a ti</h2><a class="fila" href="/articulos?sin=1">Artículos sin lecturas <b>${vistas.size ? num(sin.length) : nd} ›</b></a>
 ${fila("Fallos del contador", desde <= hoy ? fallos : undefined)}
 ${ayuda("Comparamos el mismo tramo hasta esta hora. Los fallos son días completos sin calcular desde el inicio. Las lecturas solo incluyen días con datos y hoy.")}</section>`;
}

const etiquetas = new Map([
  ["procedencia", "Procedencia"],
  ["pais", "Países"],
  ["aparato", "Aparato"],
  ["navegador", "Navegador"],
  ["dominio", "Dominios"],
  ["ruta", "Páginas"],
]);
const nombres = new Map([
  ["ia", "Desde una IA"],
  ["interno", "Desde el sitio"],
  ["otro", "Otro"],
  ["directo", "Directo"],
  ["buscador", "Buscador"],
  ["movil", "Móvil"],
  ["escritorio", "Escritorio"],
  ["tableta", "Tableta"],
]);
function lista(titulo: string, filas?: { valor: string; total: number }[]) {
  return `<section><h2>${titulo}</h2>${filas?.map(({ valor, total }) => `<div data-item>${fila(nombres.get(valor) ?? valor, total)}<progress aria-label="${e(valor)}" max="${Number(filas[0].total) || 1}" value="${Number(total)}"></progress></div>`).join("") || (filas ? "Sin registros" : nd)}</section>`;
}

function rango(url: URL, hoy: string) {
  const n = Number(url.searchParams.get("dias"));
  const dias = [7, 14, 30, 90].includes(n) ? n : 7;
  const f = url.searchParams.get("fin") ?? "";
  const fin =
    /^[1-9]\d{3}-\d\d-\d\d$/.test(f) &&
    f <= hoy &&
    Number.isFinite(Date.parse(f)) &&
    sumar(f, 0) === f
      ? f
      : hoy;
  return { inicio: sumar(fin, 1 - dias), fin, dias };
}

async function visitas(d: Datos, desde: string, url: URL) {
  const { hoy, semana, mes } = d;
  const { inicio, fin, dias } = rango(url, hoy);
  const puntos = d.serie(inicio, fin);
  const { total, faltan } = d.suma(inicio, fin);
  const dimensiones = [
    "procedencia",
    "pais",
    "aparato",
    "navegador",
    "dominio",
    "ruta",
  ] as const;
  const grupos = await Promise.all(
    dimensiones.map(async (campo) => ({
      titulo: etiquetas.get(campo)!,
      filas: total == null ? undefined : await d.desglose(campo, inicio, fin),
    })),
  );
  if (url.pathname === "/visitas.csv")
    return csv([
      ["Fecha", "Vistas", "Llegadas", "Media de 7 días"],
      ...puntos.map((p) => [
        p.fecha,
        p.vistas,
        p.llegadas,
        p.media?.toFixed(2),
      ]),
      ["Grupo", "Valor", "Vistas"],
      ...grupos.flatMap(
        (g) =>
          g.filas?.map((f) => [g.titulo, f.valor, f.total]) ?? [
            [g.titulo, nd, nd],
          ],
      ),
    ]);
  const cerrados = new Map(d.llegadas);
  cerrados.delete(hoy);
  const consejo = publicar(cerrados, [], desde);
  async function personas(
    tipo: "dia" | "semana" | "mes",
    inicio: string,
    nombre: string,
    fin = hoy,
  ) {
    const p = await d.personas(tipo, inicio, fin);
    return `<tr><th>${nombre}</th><td>${num(p?.total)}</td><td>${num(p?.nuevas)}</td><td>${num(p ? p.total - p.nuevas : undefined)}</td></tr>`;
  }
  return `<form><label>Hasta <input type="date" name="fin" max="${hoy}" value="${fin}"></label><button name="dias" value="${dias}">Aplicar</button><div class="rangos">${[7, 14, 30, 90].map((n) => `<button name="dias" value="${n}" aria-pressed="${n === dias}">${n} días</button>`).join("")}</div></form>
 <section><div class="fila"><span>${fecha(inicio)} – ${fecha(fin)}</span><a href="/visitas.csv?dias=${dias}&amp;fin=${fin}">CSV ↓</a></div>
 ${cifra(total)}${falta(faltan)}${num(d.suma(inicio, fin, d.llegadas).total)} llegadas
 ${grafica(puntos, hoy)}${ayuda("Una llegada empieza fuera del sitio. La media usa siete días cerrados consecutivos.")}</section>
 <div class="dos"><section><h2>Personas por periodo natural</h2>
 <table><thead><tr><th>Periodo</th><th>Total</th><th>Nuevas</th><th>Vuelven</th></tr></thead><tbody>
 ${await personas("dia", hoy, "Hoy")}${await personas("dia", d.ayer, "Ayer", d.ayer)}${await personas("semana", semana, "Semana actual")}${await personas("mes", mes, "Mes actual")}</tbody></table>
 ${ayuda("Contamos navegadores en cada periodo. La semana empieza el lunes. Estas cifras son independientes del rango de vistas.")}</section>
 <section><h2>¿Qué día conviene publicar?</h2><strong>${consejo.respuesta}</strong><small>Falta reunir ${consejo.falta.join(" · ")}</small></section></div>
 ${buscar}<div class="dos">${grupos.map((g) => lista(g.titulo, g.filas)).join("")}</div>`;
}

async function articulos(d: Datos, desde: string, url: URL) {
  const ruta = url.searchParams.get("ruta");
  const todos = await d.articulos();
  const sin = url.searchParams.has("sin");
  const { hoy, ayer } = d;
  const periodo = `<small>Desde ${fecha(desde)}</small>${falta(d.suma(desde, hoy).faltan)}`;
  if (!ruta)
    return `<section><div class="fila"><h2>${sin ? "Sin lecturas" : "Todos"}</h2><a href="/articulos${sin ? "" : "?sin=1"}">${sin ? "Ver todos" : "Sin lecturas"}</a></div>${periodo}${buscar}
 ${
   todos
     .filter((a) => !sin || !a.total)
     .map(
       (a) =>
         `<a class="fila articulo" data-item href="/articulos?ruta=${encodeURIComponent(a.ruta)}"><span>${e(a.cita)}<small>${e(a.titulo)}</small></span><b>${d.vistas.size ? num(a.total) : nd} ›</b></a>`,
     )
     .join("") || "Sin artículos"
 }</section>`;
  const a = todos.find((a) => a.ruta === ruta);
  if (!a || !d.vistas.size) return nd;
  const { base, finales, pasos, ia, total } = await d.ficha(ruta, desde, hoy);
  const inicioDetalle =
    a.primera.slice(0, 10) > desde ? a.primera.slice(0, 10) : desde;
  function tasa(titulo: string, n: number) {
    return `<section><h2>${titulo}</h2><strong>${base ? num((100 * n) / base) + " %" : nd}</strong>${d.suma(desde, ayer).total != null ? `<small>${num(n)} de ${num(base)}</small>` : ""}</section>`;
  }
  return `<a href="/articulos">‹ Todos los artículos</a><section><h2>${e(a.cita)}</h2>${e(a.titulo)}${periodo}${cifra(total)} vistas</section>
 <h2>Días cerrados</h2><div class="tarjetas pareja">${tasa("Llegaron al final", finales)}${tasa(
   "Siguieron",
   pasos.reduce((s, p) => s + p.total, 0),
 )}</div>
 ${ayuda("Finales del comentario y pasos a otras páginas por cada 100 vistas del artículo. Dos enlaces abiertos suman dos pasos. Procedencia y países requieren detalle de todo el periodo, disponible durante 13 meses.")}
 <div class="dos">${lista("A dónde siguieron", d.suma(desde, ayer).total == null ? undefined : pasos)}
 ${lista("Lecturas de IA", ia)}${lista("Procedencia", await d.desglose("procedencia", inicioDetalle, hoy, ruta))}${lista("Países", await d.desglose("pais", inicioDetalle, hoy, ruta))}</div>`;
}

const ajustes = `<section><h2>Vistas propias excluidas hoy</h2><strong id="excluidas">No disponible</strong></section>
 <section><h2>Exclusiones</h2>${["aparato", "conexion"].map((tipo, i) => `<div class="fila">No contar ${i ? "esta conexión" : "este navegador"}<button data-tipo="${tipo}" aria-label="No contar ${i ? "esta conexión" : "este navegador"}" disabled>No disponible</button></div>`).join("")}
 <output></output>${ayuda("La marca de este navegador dura un año. La conexión incluye a quienes compartan tu IP. Al quitar una exclusión también se borran sus totales.")}</section>`;

export async function pantalla(
  url: URL,
  env: Env,
  ahora: number,
  headers: Headers,
) {
  function respuesta(texto: string, tipo: string, status = 200) {
    headers.set("Content-Type", tipo + "; charset=utf-8");
    return new Response(texto, { headers, status });
  }
  const ruta = url.pathname;
  if (ruta === "/panel.css") return respuesta(css, "text/css");
  if (ruta === "/panel.js") return respuesta(js, "text/javascript");
  const archivo = ruta === "/visitas.csv";
  if (!rutas.has(ruta) && !archivo)
    return new Response(null, { headers, status: 404 });
  let contenido = nd;
  try {
    if (ruta === "/ajustes") contenido = ajustes;
    else {
      const d = await datos(env, ahora);
      contenido =
        ruta === "/"
          ? await escritorio(d, env.DESDE)
          : ruta === "/articulos"
            ? await articulos(d, env.DESDE, url)
            : await visitas(d, env.DESDE, url);
      if (archivo) {
        headers.set(
          "Content-Disposition",
          'attachment; filename="visitas.csv"',
        );
        return respuesta(contenido, "text/csv");
      }
    }
  } catch {
    if (archivo) return respuesta(nd, "text/plain", 503);
  }
  return respuesta(marco(ruta, contenido, dia(ahora)), "text/html");
}
