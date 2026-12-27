import { parseArgs } from "node:util";
import {
  mostrarHallazgo,
  validarRepositorio,
} from "../../src/validacion/archivos.ts";
import { leerInsumos } from "../../src/validacion/insumos.ts";

try {
  const { values } = parseArgs({ options: { insumos: { type: "string" } } });
  const hallazgos = validarRepositorio(".", {
    ...leerInsumos(values.insumos),
    exigirCorteF2b: values.insumos === undefined,
  });
  for (const hallazgo of hallazgos) console.error(mostrarHallazgo(hallazgo));
  if (hallazgos.length) process.exitCode = 1;
  else
    console.log(
      "Canon, textos, interlineal y colecciones editoriales validados.",
    );
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
