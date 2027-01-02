const desfase = 6 * 3600000;
export const hora = (ms: number) =>
  new Date(ms - desfase).toISOString().slice(0, 19);
export const dia = (ms: number) => hora(ms).slice(0, 10);
export const sumar = (fecha: string, dias: number) =>
  new Date(Date.parse(fecha) + dias * 86400000).toISOString().slice(0, 10);
export const lunes = (fecha: string) =>
  sumar(fecha, -((new Date(fecha).getUTCDay() + 6) % 7));
export function meses(fecha: string, n: number) {
  const d = new Date(fecha);
  const numero = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + n + 1, 0);
  d.setUTCDate(Math.min(numero, d.getUTCDate()));
  return d.toISOString().slice(0, 10);
}

export function cookie(headers: Headers, nombre: string) {
  return headers
    .get("Cookie")
    ?.split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(nombre + "="))
    ?.slice(nombre.length + 1);
}

export function lector(headers: Headers, ahora: number, llegada: boolean) {
  const hoy = dia(ahora);
  const sinPersona = { marcas: [0, 0, 0, 0], cabecera: undefined };
  if (headers.get("Sec-GPC") === "1") return sinPersona;
  const valor = cookie(headers, "lectura") ?? "";
  let mes = hoy.slice(0, 7),
    ultima = "";
  if (/^\d{4}-(0[1-9]|1[012])\.\d{4}-\d\d-\d\d$/.test(valor)) {
    const [inicio, fin] = valor.split(".");
    if (
      inicio + "-01" <= fin &&
      fin <= hoy &&
      Number.isFinite(Date.parse(fin)) &&
      sumar(fin, 0) === fin &&
      hoy < meses(inicio + "-01", 13)
    ) {
      mes = inicio;
      ultima = fin;
    }
  }
  // Una navegación interna sin cookie no prueba que sea una persona nueva.
  if (!ultima && !llegada) return sinPersona;
  const vence = Date.parse(meses(mes + "-01", 13)) + desfase;
  return {
    marcas: [
      +(ultima < hoy),
      +(ultima < lunes(hoy)),
      +(ultima < hoy.slice(0, 7) + "-01"),
      +!ultima,
    ],
    cabecera:
      "lectura=" +
      mes +
      "." +
      hoy +
      "; Expires=" +
      new Date(vence).toUTCString() +
      "; HttpOnly; Secure; SameSite=Lax; Path=/api/visita",
  };
}
