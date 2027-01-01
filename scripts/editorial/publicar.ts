import { cambiarEstado } from "./piezas.ts";
import { ejecutarOrden } from "./lote.ts";

ejecutarOrden(() => cambiarEstado("publicar"));
