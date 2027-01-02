import type { Punto } from "./datos.ts";
export const nd = "No disponible";
export const escapar = (texto: string) =>
  texto.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const formato = new Intl.NumberFormat("es-CR", { maximumFractionDigits: 1 });
export const num = (n?: number) => (n == null ? nd : formato.format(n));
export const fecha = (d: string) =>
  new Date(d).toLocaleDateString("es-CR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export function cambio(n?: number, antes?: number) {
  if (n == null || antes == null) return nd;
  if (!antes) return (n ? "+" : "") + num(n) + (n === 1 ? " vista" : " vistas");
  const delta = Math.round((100 * (n - antes)) / antes);
  return (delta > 0 ? "+" : "") + num(delta) + " %";
}

export function csv(filas: (string | number | undefined)[][]) {
  function celda(v: string | number | undefined) {
    const s = String(v ?? nd).replace(/[\r\n\t]/g, " ");
    const prefijo = /^[\s\p{Cf}]*[=+@－＋＠＝-]/u.test(s) ? "'" : "";
    return '"' + prefijo + s.replaceAll('"', '""') + '"';
  }
  return "\ufeff" + filas.map((f) => f.map(celda).join(",")).join("\r\n");
}

export function grafica(puntos: Punto[], hoy: string) {
  const max = Math.max(
    1,
    ...puntos.flatMap((p) => [p.vistas ?? 0, p.media ?? 0]),
  );
  const ancho = puntos.length * Math.max(40, num(max).length * 9 + 6);
  const x = (i: number) => ((i + 0.5) * 100) / puntos.length + "%";
  const y = (v: number) => 164 - (v / max) * 136;
  let barras = "",
    linea = "",
    rotulos = "";
  puntos.forEach(({ fecha: d, vistas: v, media: m }, i) => {
    const cx = x(i),
      anterior = puntos[i - 1]?.media;
    if (v != null)
      barras += `<rect x="${((i + 0.2) * 100) / puntos.length}%" y="${y(v)}" width="${60 / puntos.length}%" height="${164 - y(v)}" rx="4" fill="${d === hoy ? "url(#hoy)" : "var(--acento)"}"/>`;
    if (m != null) {
      if (anterior != null)
        linea += `<line x1="${x(i - 1)}" x2="${cx}" y1="${y(anterior)}" y2="${y(m)}"/>`;
      linea += `<circle cx="${cx}" cy="${y(m)}" r="3"/>`;
    }
    const altura =
      v == null
        ? 151
        : m != null && Math.abs(y(m) - (y(v) - 8)) < 14
          ? y(m) - 10
          : y(v) - 8;
    rotulos += `<text x="${cx}" y="${altura}" class="valor">${v == null ? "—" : num(v)}</text>
 <text x="${cx}" y="185">${d === hoy ? "Hoy" : d.slice(8) + "/" + d.slice(5, 7)}</text>`;
  });
  return `<div class="fila"><h2>Vistas por día</h2><button id="ampliar" hidden>Ampliar</button></div>
 <dialog aria-label="Gráfica horizontal"><button>Cerrar ×</button></dialog>
 <div id="serie"><div class="visor" tabindex="0" role="group" aria-label="Vistas por día, desplázate con las flechas"><svg width="${ancho}" height="196" role="img" aria-label="Vistas y media de siete días. Cifras en la tabla">
 <defs><pattern id="hoy" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="7" fill="var(--acento)"/></pattern></defs>
 ${barras}<g class="media">${linea}</g>${rotulos}</svg></div>
 <small>━●━ Media de 7 días · ▨ Hoy · — Sin dato</small></div>
 <details><summary>Ver cifras por día</summary><table><thead><tr><th>Fecha</th><th>Vistas</th><th>Llegadas</th><th>Media</th></tr></thead><tbody>${puntos.map((p) => `<tr><th>${p.fecha}</th><td>${num(p.vistas)}</td><td>${num(p.llegadas)}</td><td>${num(p.media)}</td></tr>`).join("")}</tbody></table></details>`;
}
