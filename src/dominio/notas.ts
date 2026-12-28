import type { Portada } from "../contratos/portada.ts";
type Afirmacion = Portada["afirmaciones"][number];
export function anotar(grupo: Afirmacion[], fuentes: string[]) {
  const bibliografia = fuentes.map((id) => ({
    id,
    retornos: [] as { id: string; localizador?: string }[],
  }));
  const llamadas = new Map(
    grupo.map((a, i) => [
      a,
      (a.fuentes ?? []).map(({ id, localizador }, j) => {
        const n = fuentes.indexOf(id) + 1;
        const llamada = { n, id: "nota-" + i + "-" + j, localizador };
        bibliografia[n - 1].retornos.push(llamada);
        return llamada;
      }),
    ]),
  );
  return { llamadas, bibliografia };
}
