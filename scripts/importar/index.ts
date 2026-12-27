import { parseArgs } from "node:util";
import { generar } from "./importacion.ts";

try {
  const { values } = parseArgs({ options: { check: { type: "boolean" } } });
  const { textos, interlineales } = await generar(".", values.check ?? false);
  console.log(
    `${textos} versículos RV1909, ${interlineales} interlineales OSHB y versificación del canon.`,
  );
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
