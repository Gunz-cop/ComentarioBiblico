import { lunes, sumar } from "./tiempo.ts";

export const nombres = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
];
type Google = { publicado: string; demoraDias: number; aproximada?: boolean };

function mediana(valores: number[]) {
  const orden = valores.toSorted((a, b) => a - b);
  const medio = Math.floor(orden.length / 2);
  return (orden[medio] + orden[Math.floor((orden.length - 1) / 2)]) / 2;
}

// El mapa solo contiene días cerrados. Una semana sin llegadas no
// aporta preferencia por ningún día, pero cuenta para la media mínima.
export function publicar(
  llegadas: ReadonlyMap<string, number>,
  google: Google[],
  lanzamiento: string,
) {
  const semanas: number[][] = [];
  for (const dia of llegadas.keys()) {
    if (dia < lanzamiento || lunes(dia) !== dia) continue;
    const semana = Array.from({ length: 7 }, (_, i) =>
      llegadas.get(sumar(dia, i)),
    );
    if (semana.every((n): n is number => n !== undefined)) semanas.push(semana);
  }
  const articulos = google.filter(
    (a) =>
      a.publicado > lanzamiento &&
      Number.isFinite(a.demoraDias) &&
      a.demoraDias >= 0,
  );
  const falta: string[] = [];
  if (semanas.length < 8) falta.push("8 semanas completas");
  if (semanas.flat().reduce((a, b) => a + b, 0) < 20 * 7 * semanas.length)
    falta.push("20 llegadas al día de media");
  if (articulos.length < 10)
    falta.push("tiempos de Google de 10 artículos nuevos");
  if (new Set(articulos.map((a) => a.publicado)).size < 4)
    falta.push("4 fechas de publicación");
  if (falta.length) return { respuesta: "Todavía no se sabe", falta };

  const relativas = semanas.map((s) => {
    const promedio = s.reduce((a, b) => a + b) / 7;
    return s.map((n) => (promedio ? n / promedio : 1));
  });
  const indices = nombres.map((_, i) => mediana(relativas.map((s) => s[i])));
  const mejor = Math.max(...indices);
  const dia = indices.indexOf(mejor);
  const primeras = semanas.filter(
    (s) => s.filter((n) => n > s[dia]).length < 2,
  );
  if (mejor < 1.15 || primeras.length * 2 < semanas.length)
    return { respuesta: "Da igual", falta };

  // Rango más próximo: el primer plazo que cubre a esa proporción.
  const plazos = articulos.map((a) => a.demoraDias).sort((a, b) => a - b);
  const cuartil = (p: number) => plazos[Math.ceil(plazos.length * p) - 1];
  const demora = cuartil(0.75);
  const respuesta =
    demora - cuartil(0.25) > 3
      ? "Publica con margen, el día da igual"
      : nombres[(dia + 7 - (Math.ceil(demora) % 7)) % 7];
  return { respuesta, falta, aproximada: articulos.some((a) => a.aproximada) };
}
