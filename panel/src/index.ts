import { visita, guardar } from "./avisos.ts";
import { diaria, actualizar, indice } from "./tareas.ts";
import { dia } from "./tiempo.ts";
import { panel } from "./propietario.ts";

export interface Env {
  DB: D1Database;
  LIMITE: RateLimit;
  DOMINIO: string;
  DESDE: string;
  ACCESS_ISSUER: string;
  ACCESS_AUD: string;
  FIRMA: string;
}

function programa(ua: string) {
  const nombres = [
    "GPTBot",
    "ChatGPT-User",
    "OAI-SearchBot",
    "ClaudeBot",
    "Claude-User",
    "Claude-SearchBot",
    "PerplexityBot",
    "Perplexity-User",
    "Google-Extended",
    "GoogleOther",
    "Meta-ExternalAgent",
    "Amazonbot",
    "Bytespider",
    "CCBot",
  ];
  return (
    nombres.find((n) => ua.toLowerCase().includes(n.toLowerCase())) ??
    (/googlebot|bingbot|duckduckbot|yandexbot|baiduspider/i.test(ua)
      ? "buscador"
      : "desconocido")
  );
}

export default {
  async fetch(r: Request, env: Env, ctx: ExecutionContext) {
    const { origin, pathname } = new URL(r.url);
    if (origin === "https://panel." + env.DOMINIO)
      return panel(r, env, Date.now());
    if (origin !== "https://" + env.DOMINIO)
      return new Response(null, { status: 404 });
    if (pathname === "/api/visita") return visita(r, env, ctx, Date.now());
    if (!pathname.startsWith("/agentes/") && pathname !== "/llms.txt")
      return fetch(r);
    ctx.passThroughOnException();
    const archivo = await fetch(r);
    try {
      if (
        r.method === "GET" &&
        archivo.status === 200 &&
        (pathname === indice ||
          pathname === "/llms.txt" ||
          /^\/agentes\/(?:[a-z0-9-]+\/)+index\.md$/.test(pathname))
      ) {
        guardar(
          ctx,
          env.DB.prepare(
            "INSERT INTO lecturas VALUES(?,?,?,1) ON CONFLICT DO UPDATE SET total=total+1",
          ).bind(
            dia(Date.now()),
            pathname,
            programa(r.headers.get("User-Agent") ?? ""),
          ),
        );
      }
    } catch {
      console.error("Error al contar una lectura");
    }
    return archivo;
  },
  async scheduled(event: ScheduledController, env: Env) {
    try {
      if (event.cron === "0 * * * *")
        await actualizar(env, event.scheduledTime);
      else if (event.cron === "15 6 * * *")
        await diaria(env, event.scheduledTime);
    } catch {
      throw Error("Falló la tarea del contador");
    }
  },
} satisfies ExportedHandler<Env>;
