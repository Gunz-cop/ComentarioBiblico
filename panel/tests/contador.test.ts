// Todos los datos son ficticios. El reloj se controla en cada prueba.
import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { generateKeyPair, SignJWT } from "jose";
import worker from "../src/index.ts";
import { panel } from "../src/propietario.ts";
import { lector, dia } from "../src/tiempo.ts";
import { diaria, actualizar } from "../src/tareas.ts";

const origen = "https://example.invalid";
const admin = "https://panel.example.invalid";
const ahora = Date.parse("2030-04-01T06:00:00Z");
const navegador =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const vista = { ruta: "/articulo/", evento: "vista", anterior: "" };
let db, env, ctx, pendientes;
function sentencia(sql, ...args) {
  const stmt = db.prepare(sql);
  return {
    bind: (...values) => sentencia(sql, ...values),
    run: async () => stmt.run(...args),
    all: async () => ({ results: stmt.all(...args) }),
  };
}
const filas = (sql) =>
  db
    .prepare(sql)
    .all()
    .map((f) => ({ ...f }));
const tabla = (nombre) => filas("SELECT * FROM " + nombre);
beforeEach(() => {
  mock.timers.enable({ apis: ["Date"], now: ahora });
  db = new DatabaseSync(":memory:");
  db.exec(readFileSync("migrations/0001_contador.sql", "utf8"));
  env = {
    DOMINIO: "example.invalid",
    ACCESS_ISSUER: "https://ejemplo.cloudflareaccess.com",
    ACCESS_AUD: "ejemplo",
    FIRMA: crypto.randomUUID(),
    DESDE: "2030-03-29",
    DB: {
      prepare: sentencia,
      batch: async (comandos) => {
        for (const c of comandos) await c.run();
      },
    },
    LIMITE: { limit: mock.fn(async () => ({ success: true })) },
  };
  pendientes = [];
  ctx = {
    waitUntil: (p) => pendientes.push(p),
    passThroughOnException: mock.fn(),
  };
  mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        "<loc>" + origen + "/</loc><loc>" + origen + "/articulo/</loc>",
      ),
  );
});
afterEach(async () => {
  await Promise.all(pendientes);
  mock.restoreAll();
  mock.timers.reset();
  db.close();
});

function aviso(
  data = vista,
  headers = {},
  cf = {},
  method = "POST",
  host = origen,
) {
  const r = new Request(host + "/api/visita", {
    method,
    headers: {
      Origin: origen,
      "Content-Type": "application/json",
      "User-Agent": navegador,
      ...headers,
    },
    body:
      method === "GET"
        ? undefined
        : typeof data === "string"
          ? data
          : JSON.stringify(data),
  });
  return worker.fetch(Object.assign(r, { cf }), env, ctx);
}

test("P-CA5: lista cerrada de todas las columnas y valores de una visita", async () => {
  const columnas = {
    detalle:
      "hora ruta anterior procedencia dominio pais aparato navegador llegada primera_dia primera_semana primera_mes nueva",
    personas: "periodo inicio total nuevas",
    vistas: "dia dimension valor total",
    finales: "dia ruta total",
    pasos: "dia desde hasta total",
    lecturas: "dia ruta programa total",
    articulos: "ruta cita titulo primera",
    exclusiones: "tipo clave",
    excluidas: "tipo clave dia total",
  };
  assert.deepEqual(
    filas("SELECT name FROM sqlite_schema WHERE type='table'")
      .map((t) => t.name)
      .sort(),
    Object.keys(columnas).sort(),
  );
  for (const [nombre, lista] of Object.entries(columnas))
    assert.equal(
      filas("pragma table_info(" + nombre + ")")
        .map((c) => c.name)
        .join(" "),
      lista,
    );
  const res = await aviso(
    { ...vista, anterior: "chatgpt.com" },
    { Cookie: "lectura=2029-12.2030-03-31", "CF-Connecting-IP": "192.0.2.1" },
    { country: "CR" },
  );
  assert.equal(res.status, 204);
  assert.deepEqual(tabla("detalle"), [
    {
      hora: "2030-04-01T00:00:00",
      ruta: vista.ruta,
      anterior: null,
      procedencia: "ia",
      dominio: "chatgpt.com",
      pais: "CR",
      aparato: "escritorio",
      navegador: "Chrome",
      llegada: 1,
      primera_dia: 1,
      primera_semana: 1,
      primera_mes: 1,
      nueva: 0,
    },
  ]);
});

test("P-CA6: visitas diarias no alargan la cookie. Vence a medianoche local", () => {
  let valor = "";
  const fin = Date.parse("2031-05-01T06:00:00Z");
  for (let ms = ahora; ms <= fin; ms += 86400000) {
    const { cabecera, marcas } = lector(
      new Headers({ Cookie: valor }),
      ms,
      true,
    );
    const nueva = ms === ahora || ms === fin;
    assert.equal(marcas[3], +nueva);
    valor = "lectura=" + (ms === fin ? "2031-05" : "2030-04") + "." + dia(ms);
    assert.equal(
      cabecera,
      valor +
        "; Expires=" +
        new Date(ms === fin ? "2032-06-01T06:00:00Z" : fin).toUTCString() +
        "; HttpOnly; Secure; SameSite=Lax; Path=/api/visita",
    );
  }
  for (const invalida of [
    "2030-02.2030-02-30",
    "2030-04.2030-04-02",
    "2030-04.2030-03-01",
    "mal",
  ])
    assert.equal(
      lector(new Headers({ Cookie: "lectura=" + invalida }), ahora, true)
        .marcas[3],
      1,
    );
});

test("P-CA7: medianoche de Costa Rica, lunes y mes independientes", () => {
  for (const [ayer, actual, marcas] of [
    ["2030-03-31", "2030-04-01", [1, 1, 1, 0]],
    ["2030-04-01", "2030-04-02", [1, 0, 0, 0]],
    ["2030-04-07", "2030-04-08", [1, 1, 0, 0]],
    ["2030-04-30", "2030-05-01", [1, 0, 1, 0]],
  ]) {
    const headers = new Headers({ Cookie: "lectura=2030-03." + ayer });
    const ms = Date.parse(actual + "T06:00Z");
    assert.deepEqual(lector(headers, ms - 1, true).marcas, [0, 0, 0, 0]);
    assert.deepEqual(lector(headers, ms, true).marcas, marcas);
  }
});
test("P-CA8: cinco páginas sin cookies y GPC", async () => {
  for (let i = 0; i < 5; i++) await aviso({ ...vista, anterior: i ? "/" : "" });
  const gpc = await aviso(vista, {
    "Sec-GPC": "1",
    Cookie: "lectura=2030-03.2030-03-01",
  });
  assert.equal(gpc.headers.get("Set-Cookie"), null);
  assert.deepEqual(
    tabla("detalle").map((x) => x.primera_dia),
    [1, 0, 0, 0, 0, 0],
  );
});

test("P-CA9 y P-CA10: recuperar huecos, meses naturales, retención e idempotencia", async () => {
  mock.timers.setTime(ahora - 3 * 86400000);
  await aviso();
  mock.timers.setTime(ahora - 1);
  await aviso({ ...vista, anterior: "/" });
  mock.timers.setTime(ahora);
  await aviso();
  await diaria(env, ahora);
  const totales = () =>
    filas("SELECT dia,total FROM vistas WHERE dimension='total' ORDER BY dia");
  assert.deepEqual(
    totales().map((f) => f.total),
    [1, 0, 1],
  );
  assert.equal(tabla("pasos")[0].desde, "/");
  assert.deepEqual(
    tabla("personas")
      .filter((p) => p.periodo !== "dia")
      .map((p) => p.total),
    [1, 1],
  );
  const foto = () =>
    ["personas", "vistas", "pasos"].map((n) =>
      filas("SELECT * FROM " + n + " ORDER BY 1,2,3"),
    );
  const antes = foto();
  db.exec("DELETE FROM vistas WHERE dia='2030-03-29'");
  await diaria(env, ahora);
  await diaria(env, ahora);
  assert.deepEqual(foto(), antes);
  await diaria(env, Date.parse("2031-05-01T06:00Z"));
  assert.deepEqual(
    tabla("detalle").map((x) => x.hora),
    ["2030-04-01T00:00:00"],
  );
  assert.ok(tabla("personas").some((p) => p.inicio === "2030-03-31"));
  await diaria(env, Date.parse("2032-05-01T06:00Z"));
  assert.ok(!tabla("personas").some((p) => p.inicio < "2030-04-01"));
  assert.ok(tabla("personas").some((p) => p.inicio === "2030-04-01"));
  assert.deepEqual(
    totales()
      .slice(0, 4)
      .map((f) => f.total),
    [1, 0, 1, 1],
  );
});

test("P-CA11: el sitio responde primero y una caída de D1 no cambia la respuesta", async () => {
  const log = mock.method(console, "error", () => {});
  for (const ruta of [
    "/agentes/articulo/index.md",
    "/llms.txt",
    "/agentes/v1/indice.json",
  ]) {
    const archivo = new Response("contenido", {
      headers: { Link: "canónica", "X-Robots-Tag": "noindex" },
    });
    const orden = [];
    fetch.mock.mockImplementation(async () => {
      orden.push("sitio");
      return archivo;
    });
    env.DB.prepare = () => {
      orden.push("base");
      return {
        bind: () => ({
          run: async () => {
            throw Error("dato sensible");
          },
        }),
      };
    };
    const res = await worker.fetch(new Request(origen + ruta), env, ctx);
    assert.equal(res, archivo);
    assert.deepEqual(orden, ["sitio", "base"]);
    assert.equal(await res.text(), "contenido");
  }
  assert.equal(ctx.passThroughOnException.mock.callCount(), 3);
  await Promise.all(pendientes);
  assert.deepEqual(
    log.mock.calls.map((c) => c.arguments),
    Array(3).fill(["Error de escritura del contador"]),
  );
});

test("Lecturas correctas, buscadores y desconocidos. Sin copiar el agente", async () => {
  for (const ua of ["GPTBot/1.2", "Googlebot/1", "inventado", "inventado"])
    await worker.fetch(
      new Request(origen + "/llms.txt", { headers: { "User-Agent": ua } }),
      env,
      ctx,
    );
  fetch.mock.mockImplementation(
    async () => new Response(null, { status: 404 }),
  );
  await worker.fetch(new Request(origen + "/llms.txt"), env, ctx);
  assert.deepEqual(
    tabla("lecturas").map((f) => [f.programa, f.total]),
    [
      ["GPTBot", 1],
      ["buscador", 1],
      ["desconocido", 2],
    ],
  );
});

test("P-CA12: origen, dominio, método, tamaño real, tipo, forma, ruta y límite antes de D1", async () => {
  for (const args of [
    [vista, { Origin: admin }],
    [vista, {}, {}, "POST", admin],
    [vista, {}, {}, "GET"],
    [vista, { "Content-Type": "text/plain" }],
    [" ".repeat(1025) + JSON.stringify(vista)],
    ["{"],
    [{ ...vista, extra: true }],
    [{ ...vista, evento: "otro" }],
    [{ ...vista, ruta: "/inventada/" }],
    [{ ...vista, anterior: "https://example.invalid/" }],
    [{ ...vista, anterior: "192.0.2.1" }],
  ])
    await aviso(...args);
  assert.equal(env.LIMITE.limit.mock.callCount(), 0);
  env.LIMITE.limit = async () => ({ success: false });
  const preparar = mock.method(env.DB, "prepare");
  await aviso();
  assert.equal(preparar.mock.callCount(), 0);
  assert.deepEqual(tabla("detalle"), []);
});

test("P-CA12: bots y centros de datos. Respuesta antes de la escritura, fallo sin datos", async () => {
  await aviso(vista, { "User-Agent": "Googlebot" });
  await aviso(vista, {}, { asn: 16509 });
  assert.deepEqual(tabla("detalle"), []);
  const log = mock.method(console, "error", () => {});
  const { promise, reject } = Promise.withResolvers();
  env.DB.prepare = (sql) =>
    sql.startsWith("INSERT")
      ? { bind: () => ({ run: () => promise }) }
      : sentencia(sql);
  assert.equal((await aviso()).status, 204);
  assert.equal(pendientes.length, 1);
  reject(Error("dato sensible"));
  await Promise.all(pendientes);
  env.DB.prepare = () => {
    throw Error("dato sensible");
  };
  assert.equal((await aviso()).status, 204);
  assert.deepEqual(
    log.mock.calls.map((c) => c.arguments),
    [["Error de escritura del contador"], ["Error al contar una visita"]],
  );
});

test("P-CA13: firma, emisor, audiencia, vencimiento, origen y dominio. Revocación de aparato y conexión", async () => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const token = async (datos = {}, key = privateKey) =>
    new SignJWT({
      type: "app",
      iss: env.ACCESS_ISSUER,
      aud: env.ACCESS_AUD,
      sub: "propietario",
      nbf: ahora / 1000 - 1,
      exp: ahora / 1000 + 60,
      ...datos,
    })
      .setProtectedHeader({ alg: "RS256" })
      .sign(key);
  const bueno = await token();
  const conexion = { "CF-Connecting-IP": "192.0.2.7" };
  const cambiar = (
    jwt,
    host = admin,
    origin = admin,
    method = "POST",
    headers = {},
    tipo = "aparato",
  ) =>
    panel(
      new Request(host + "/exclusiones?tipo=" + tipo, {
        method,
        headers: {
          ...conexion,
          Origin: origin,
          "Cf-Access-Jwt-Assertion": jwt,
          ...headers,
        },
      }),
      env,
      ahora,
      async () => publicKey,
    );
  for (const falso of [
    "",
    "invalido",
    await token({ aud: "otra" }),
    await token({ iss: origen }),
    await token({ exp: ahora / 1000 }),
    await token({ nbf: ahora / 1000 + 1 }),
    await token({}, (await generateKeyPair("RS256")).privateKey),
  ]) {
    const res = await cambiar(falso);
    assert.equal(res.status, 403);
    assert.equal(res.body, null);
  }
  assert.equal((await cambiar(bueno, origen)).status, 403);
  assert.equal((await cambiar(bueno, admin, origen)).status, 403);
  assert.equal(
    (await worker.fetch(new Request(admin + "/"), env, ctx)).status,
    403,
  );
  assert.deepEqual(tabla("exclusiones"), []);
  const alta = await cambiar(bueno);
  const marca = alta.headers.get("set-cookie");
  assert.match(
    marca,
    /Domain=example.invalid; Path=\/; Secure; HttpOnly; SameSite=Strict/,
  );
  const headers = { Cookie: marca.split(";")[0] };
  await aviso(vista, { ...headers, "User-Agent": "Googlebot" });
  await aviso(vista, headers);
  assert.equal(tabla("excluidas")[0].total, 2);
  await aviso(vista, { Cookie: headers.Cookie + "x" });
  assert.equal(tabla("detalle").length, 1);
  assert.equal(
    (await cambiar(bueno, admin, admin, "DELETE", headers)).status,
    204,
  );
  await aviso(vista, headers);
  assert.equal(tabla("detalle").length, 2);
  assert.deepEqual(tabla("excluidas"), []);
  await cambiar(bueno, admin, admin, "POST", {}, "conexion");
  await aviso(vista, conexion);
  assert.equal(tabla("excluidas")[0].total, 1);
  assert.ok(!JSON.stringify(tabla("exclusiones")).includes("192.0.2.7"));
  await cambiar(bueno, admin, admin, "DELETE", {}, "conexion");
  await aviso(vista, conexion);
  assert.equal(tabla("detalle").length, 3);
});

test("Índice horario conserva primera aparición. Solo un artículo admite fin", async () => {
  const publicar = async (titulo, ms) => {
    fetch.mock.mockImplementation(async () =>
      Response.json([{ html: origen + vista.ruta, cita: "Ejemplo", titulo }]),
    );
    await actualizar(env, ms);
  };
  await publicar("Uno", ahora);
  await publicar("Dos", ahora + 3600000);
  assert.deepEqual(tabla("articulos"), [
    {
      ruta: vista.ruta,
      cita: "Ejemplo",
      titulo: "Dos",
      primera: "2030-04-01T00:00:00",
    },
  ]);
  fetch.mock.mockImplementation(async (url) =>
    url.endsWith("indice.json")
      ? Response.json([{ html: origen + vista.ruta }])
      : new Response(
          "<loc>" + origen + "/</loc><loc>" + origen + "/articulo/</loc>",
        ),
  );
  for (const ruta of ["/", vista.ruta])
    await aviso({ ...vista, ruta, evento: "fin" });
  assert.deepEqual(tabla("finales"), [
    { dia: "2030-04-01", ruta: vista.ruta, total: 1 },
  ]);
  assert.deepEqual(tabla("detalle"), []);
});

test("P-CA9: rescata un día antiguo antes de purgarlo tras una interrupción prolongada", async () => {
  await aviso();
  await diaria(env, Date.parse("2031-06-01T06:00Z"));
  assert.deepEqual(tabla("detalle"), []);
  assert.equal(
    filas(
      "SELECT total FROM vistas WHERE dia='2030-04-01' AND dimension='total'",
    )[0].total,
    1,
  );
});
