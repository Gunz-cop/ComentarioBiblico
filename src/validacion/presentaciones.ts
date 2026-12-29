import { existsSync, readFileSync } from "node:fs";
import {
  tradiciones,
  type Presentacion,
  type Tradicion,
} from "../contratos/presentaciones.ts";
import type { Informar } from "./reglas.ts";

// La tabla que aprueba el propietario es la única fuente de la tradición.
export const TABLA_PRESENTACIONES =
  ".agents/skills/references/presentaciones.md";

const porSeccion: Record<string, Tradicion> = {
  Judíos: "judía",
  Cristianos: "cristiana",
  "Estudiosos modernos": "académica",
};
const PENDIENTES = "Pendientes de aprobación";
const SIN_TRADICION = ["", "—", "por decidir"];

export function interpretarPresentaciones(texto: string, informar: Informar) {
  const tabla = new Map<string, Presentacion>();
  let seccion = "";
  for (const linea of texto.split(/\r?\n/u)) {
    if (linea.startsWith("## ")) seccion = linea.slice(3).trim();
    if (!linea.startsWith("|")) continue;
    const [nombre = "", presentacion = "", columna = ""] = linea
      .split("|")
      .slice(1, -1)
      .map((celda) => celda.trim());
    if (nombre === "Nombre" || /^:?-+:?$/u.test(nombre)) continue;
    const valor = columna.toLowerCase();
    const tradicion =
      tradiciones.find((t) => t === valor) ??
      (valor ? undefined : porSeccion[seccion]);
    if (!nombre || !presentacion)
      informar(
        nombre || seccion,
        "RE-040",
        "Completa el nombre y la presentación de la fila.",
      );
    else if (tabla.has(nombre))
      informar(nombre, "RE-040", "Deja una sola fila por autor u obra.");
    else if (!tradicion && !SIN_TRADICION.includes(valor))
      informar(
        nombre,
        "RE-040",
        `Usa una tradición conocida: ${tradiciones.join(", ")}, «por decidir» o «—».`,
      );
    else
      tabla.set(nombre, {
        presentacion,
        tradicion,
        pendiente: seccion === PENDIENTES,
      });
  }
  return tabla;
}

export function leerPresentaciones(archivo: string, informar: Informar) {
  return existsSync(archivo)
    ? interpretarPresentaciones(readFileSync(archivo, "utf8"), informar)
    : new Map<string, Presentacion>();
}
