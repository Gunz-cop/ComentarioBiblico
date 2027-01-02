// Datos ficticios. Wrangler crea los bindings en memoria y no usa la base de desarrollo.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import worker from "../src/index.ts";

test("D1 y límite locales de Wrangler: de una vista al cierre diario", async (t) => {
  const local = await getPlatformProxy({
    persist: false,
    remoteBindings: false,
  });
  t.after(() => local.dispose());
  const { env } = local;
  const sql = readFileSync("migrations/0001_contador.sql", "utf8").replace(
    /^--.*$/gm,
    "",
  );
  await env.DB.batch(
    sql
      .split(";")
      .filter((s) => s.trim())
      .map((s) => env.DB.prepare(s)),
  );
  const now = Date.parse("2030-05-02T05:59:59Z");
  t.mock.timers.enable({ apis: ["Date"], now });
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("<loc>https://example.invalid/</loc>"),
  );
  const pendientes = [];
  const respuesta = await worker.fetch(
    new Request("https://example.invalid/api/visita", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://example.invalid",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
      },
      body: JSON.stringify({ evento: "vista", ruta: "/", anterior: "" }),
    }),
    env,
    { waitUntil: (p) => pendientes.push(p) },
  );
  assert.equal(respuesta.status, 204);
  assert.ok(respuesta.headers.has("Set-Cookie"));
  await Promise.all(pendientes);
  await worker.scheduled(
    { cron: "15 6 * * *", scheduledTime: now + 901000 },
    { ...env, DESDE: "2030-05-01" },
  );
  assert.equal(
    await env.DB.prepare(
      "SELECT total FROM vistas WHERE dia='2030-05-01' AND dimension='total'",
    ).first("total"),
    1,
  );
});
