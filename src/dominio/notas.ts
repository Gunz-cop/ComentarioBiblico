/** Una afirmación, o las Biblias que comparten una traducción. */
export interface Citable {
  fuentes?: { id: string; localizador?: string }[];
}
interface Obra {
  id: string;
  n: number;
  retornos: Map<string | undefined, { id: string; numero: number }[]>;
  total: number;
}

export function anotar(grupo: Citable[]) {
  const obras = new Map<string, Obra>();
  const llamadas = new Map(
    grupo.map((a, i) => [
      a,
      (a.fuentes ?? []).map(({ id, localizador }, j) => {
        let obra = obras.get(id);
        if (!obra) {
          obra = { id, n: obras.size + 1, retornos: new Map(), total: 0 };
          obras.set(id, obra);
        }
        const llamada = { n: obra.n, id: "nota-" + i + "-" + j, localizador };
        const enlaces = obra.retornos.get(localizador) ?? [];
        enlaces.push({ id: llamada.id, numero: ++obra.total });
        obra.retornos.set(localizador, enlaces);
        return llamada;
      }),
    ]),
  );
  return { llamadas, bibliografia: [...obras.values()] };
}
