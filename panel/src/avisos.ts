import { leerIndice } from "./tareas.ts";
import { isbot } from "isbot";
import { propietario } from "./propietario.ts";
import { dia, hora, lector } from "./tiempo.ts";
import type { Env } from "./index.ts";

// No descartar redes compartidas por servicios de retransmisión privados.
const centros = new Set([
  16509, 14618, 15169, 396982, 8075, 14061, 24940, 16276, 63949, 31898, 20473,
  51167, 45102, 132203, 12876, 60781,
]);

async function cuerpo(r: Request) {
  const max = 1024;
  if (!r.body || Number(r.headers.get("Content-Length")) > max) return;
  const stream = r.body.getReader();
  const buffer = new Uint8Array(max);
  let n = 0;
  while (true) {
    const { value, done } = await stream.read();
    if (done) break;
    if (n + value.length > max) {
      void stream.cancel();
      return;
    }
    buffer.set(value, n);
    n += value.length;
  }
  try {
    const dato = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, n)),
    );
    if (
      dato &&
      Object.keys(dato).sort().join(",") === "anterior,evento,ruta" &&
      typeof dato.ruta === "string" &&
      typeof dato.anterior === "string" &&
      (dato.evento === "vista" || dato.evento === "fin")
    )
      return dato as {
        ruta: string;
        anterior: string;
        evento: "fin" | "vista";
      };
  } catch {
    return;
  }
}

// El mapa de producción contiene las páginas publicadas, incluidas las no bíblicas.
async function publicadas(origen: string) {
  const mapa = await fetch(origen + "/sitemap-0.xml", {
    redirect: "error",
    cf: { cacheTtl: 60 },
  });
  if (!mapa.ok) throw Error("Mapa no disponible");
  const rutas = new Set<string>();
  for (const [, url] of (await mapa.text()).matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (url.startsWith(origen + "/")) rutas.add(url.slice(origen.length));
  }
  return rutas;
}

function clasificar(anterior: string, rutas: Set<string>) {
  if (!anterior) return ["directo", null, null];
  if (anterior.startsWith("/"))
    return ["interno", null, rutas.has(anterior) ? anterior : null];
  // Solo DNS. Ni direcciones literales ni rutas, credenciales o parámetros.
  if (
    anterior.length > 253 ||
    !/^(?:[a-z0-9-]{1,63}\.)+[a-z]{2,63}$/.test(anterior)
  )
    return;
  const tipo =
    /(^|\.)(chatgpt\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/.test(
      anterior,
    )
      ? "ia"
      : /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|brave\.com)$/.test(
            anterior,
          )
        ? "buscador"
        : "otro";
  return [tipo, anterior, null];
}

function cliente(ua: string) {
  const aparato = /ipad|android(?!.*mobile)/i.test(ua)
    ? "tableta"
    : /mobi|iphone/i.test(ua)
      ? "movil"
      : /windows|macintosh|linux|cros/i.test(ua)
        ? "escritorio"
        : "otro";
  const navegador = /edg/i.test(ua)
    ? "Edge"
    : /opr\//i.test(ua)
      ? "Opera"
      : /chrome|crios/i.test(ua)
        ? "Chrome"
        : /firefox|fxios/i.test(ua)
          ? "Firefox"
          : /safari/i.test(ua)
            ? "Safari"
            : "otro";
  return [aparato, navegador];
}

export function guardar(ctx: ExecutionContext, stmt: D1PreparedStatement) {
  ctx.waitUntil(
    stmt.run().catch(() => console.error("Error de escritura del contador")),
  );
}

export async function visita(
  r: Request,
  env: Env,
  ctx: ExecutionContext,
  ahora: number,
) {
  const respuesta = (marca?: string) =>
    new Response(null, {
      status: 204,
      headers: marca ? { "Set-Cookie": marca } : {},
    });
  try {
    const origen = "https://" + env.DOMINIO;
    if (
      r.method !== "POST" ||
      r.url !== origen + "/api/visita" ||
      r.headers.get("Origin") !== origen ||
      !/^application\/json(?:;\s*charset=utf-8)?$/i.test(
        r.headers.get("Content-Type") ?? "",
      )
    )
      return respuesta();
    const aviso = await cuerpo(r);
    if (!aviso) return respuesta();
    const { ruta, evento, anterior } = aviso;
    if (!/^\/(?:[a-z0-9-]+\/)*$/.test(ruta)) return respuesta();
    // El índice vigente valida los finales incluso antes de la primera tarea horaria.
    if (
      evento === "fin" &&
      !(await leerIndice(origen)).some((a) => a.html === origen + ruta)
    )
      return respuesta();
    const rutas = await publicadas(origen);
    const fuente = clasificar(anterior, rutas);
    if (!rutas.has(ruta) || !fuente) return respuesta();
    // Límite compartido por red y página, sin IP ni clave por lector.
    const asn = Number(r.cf?.asn ?? 0);
    if (!(await env.LIMITE.limit({ key: asn + ":" + ruta })).success)
      return respuesta();
    const propio = await propietario(r, env);
    if (propio) {
      if (evento === "vista")
        guardar(
          ctx,
          env.DB.prepare(
            "INSERT INTO excluidas VALUES(?,?,?,1) ON CONFLICT DO UPDATE SET total=total+1",
          ).bind(propio.tipo, propio.clave, dia(ahora)),
        );
      return respuesta();
    }
    const ua = r.headers.get("User-Agent");
    if (!ua || isbot(ua) || centros.has(asn)) return respuesta();
    if (evento === "fin") {
      guardar(
        ctx,
        env.DB.prepare(
          "INSERT INTO finales VALUES(?,?,1) ON CONFLICT DO UPDATE SET total=total+1",
        ).bind(dia(ahora), ruta),
      );
      return respuesta();
    }
    const [tipo, dominio, previa] = fuente;
    const llegada = tipo !== "interno";
    const { marcas, cabecera } = lector(r.headers, ahora, llegada);
    const pais = String(r.cf?.country ?? "");
    guardar(
      ctx,
      env.DB.prepare(
        "INSERT INTO detalle VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
      ).bind(
        hora(ahora),
        ruta,
        previa,
        tipo,
        dominio,
        /^[A-Z]{2}$/.test(pais) ? pais : null,
        ...cliente(ua),
        +llegada,
        ...marcas,
      ),
    );
    return respuesta(cabecera);
  } catch {
    console.error("Error al contar una visita");
    return respuesta();
  }
}
