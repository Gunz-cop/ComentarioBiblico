import type { ReferenciaCruzada } from "../contratos/referencias.ts";

export function referenciasInversas(directas: readonly ReferenciaCruzada[]) {
  const inversas = new Map<string, ReferenciaCruzada[]>();
  for (const referencia of directas) {
    const grupo = inversas.get(referencia.destino) ?? [];
    grupo.push(referencia);
    inversas.set(referencia.destino, grupo);
  }
  return inversas;
}
