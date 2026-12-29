export const tradiciones = ["judía", "cristiana", "académica"] as const;
export type Tradicion = (typeof tradiciones)[number];

export interface Presentacion {
  presentacion: string;
  /** Sin tradición: es una obra de consulta o el propietario aún no la decide. */
  tradicion?: Tradicion;
  /** La fila espera la aprobación del propietario. */
  pendiente: boolean;
}
/** Clave: el nombre tal como figura en la tabla. */
export type Presentaciones = ReadonlyMap<string, Presentacion>;
