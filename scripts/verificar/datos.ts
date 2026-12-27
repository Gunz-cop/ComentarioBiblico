import { existsSync } from "node:fs";

if (existsSync("data") || existsSync("content")) {
  throw new Error(
    "Hay datos o contenido. Añade sus validadores antes de incorporarlos.",
  );
}

console.log("F0: todavía no hay datos ni contenido editorial que validar.");
