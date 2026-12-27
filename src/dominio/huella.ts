import { createHash } from "node:crypto";

export interface Revision {
  estado: "borrador" | "aprobado" | "publicado";
  revisadoPor: string | null;
  fechaRevision: string | null;
  huellaRevisada: string | null;
}

const metadatos = new Set([
  "estado",
  "revisadoPor",
  "fechaRevision",
  "huellaRevisada",
  "versionEsquema",
  "asistidoPorIA",
]);

function canonizar(valor: unknown): unknown {
  if (typeof valor === "string") {
    return valor
      .normalize("NFC")
      .replace(/[\u2018\u2019]/gu, "'")
      .replace(/[\u201C\u201D]/gu, '"')
      .replace(/\s+/gu, " ")
      .trim();
  }
  if (Array.isArray(valor)) return valor.map(canonizar);
  if (valor && typeof valor === "object") {
    return Object.fromEntries(
      Object.entries(valor)
        .sort(([a], [b]) => (a < b ? -1 : Number(a > b)))
        .map(([clave, dato]) => [clave, canonizar(dato)]),
    );
  }
  return valor;
}

export function huella<T extends Revision>(pieza: T) {
  const contenido = Object.fromEntries(
    Object.entries(pieza).filter(([clave]) => !metadatos.has(clave)),
  );
  return createHash("sha256")
    .update(JSON.stringify(canonizar(contenido)))
    .digest("hex");
}
