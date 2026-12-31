import { parseArgs } from "node:util";
import { globSync } from "node:fs";
import { esquemaFuente } from "../../src/contratos/fuentes.ts";
import { leerArchivo } from "../../src/validacion/archivos.ts";
import { ejecutar, ejecutarOrden, fechaLocal, preparar } from "./lote.ts";

ejecutarOrden(() => {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { persona: { type: "string" }, insumos: { type: "string" } },
  });
  const persona = values.persona?.trim();
  if (!persona || !positionals.length)
    throw new Error(
      "Usa npm run editorial:verificar-fuentes -- <id> ... --persona «Nombre de quien verificó».",
    );
  const rutas = new Map(
    globSync("data/fuentes/**/*.{json,yaml,yml}").map((ruta) => [
      esquemaFuente.parse(leerArchivo(ruta)).id,
      ruta,
    ]),
  );
  const fecha = fechaLocal();
  const cambios = positionals.map((id) => {
    const ruta = rutas.get(id);
    if (!ruta || /^todas$/iu.test(id) || /[*?\[\]{}]/u.test(id))
      throw new Error(`Indica una fuente por su ID exacto: ${id}.`);
    return preparar(ruta, (_, dato) => {
      if (esquemaFuente.parse(dato).id !== id)
        throw new Error(`Cambió la fuente ${id}.`);
      return { verificadaPor: persona, fechaVerificacion: fecha };
    });
  });
  ejecutar(cambios, values.insumos);
  console.log("Verificación registrada.");
});
