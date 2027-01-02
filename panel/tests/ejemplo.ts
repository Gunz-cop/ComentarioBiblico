// Datos inventados. Tanto la firma como la base existen solo durante la prueba.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { generateKeyPair, SignJWT } from "jose";
import { panel } from "../src/propietario.ts";
import { diaria } from "../src/tareas.ts";
import { sumar } from "../src/tiempo.ts";
export const origen = "https://panel.example.invalid";
export const ahora = Date.parse("2030-04-18T19:30:00Z");
export async function ejemplo(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(readFileSync("migrations/0001_contador.sql", "utf8"));
  function prepare(sql, params = []) {
    const stmt = db.prepare(sql);
    return {
      bind: (...p) => prepare(sql, p),
      all: async () => ({ results: stmt.all(...params) }),
      run: async () => stmt.run(...params),
    };
  }
  const env = {
    DB: {
      prepare,
      batch: async (list) => Promise.all(list.map((s) => s.run())),
    },
    DOMINIO: "example.invalid",
    ACCESS_ISSUER: "https://ejemplo.cloudflareaccess.com",
    ACCESS_AUD: "prueba",
    FIRMA: crypto.randomUUID(),
    DESDE: "2030-01-01",
  };
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const token = await new SignJWT({
    type: "app",
    iss: env.ACCESS_ISSUER,
    aud: env.ACCESS_AUD,
    sub: "prueba",
    nbf: ahora / 1000 - 1,
    exp: ahora / 1000 + 60,
  })
    .setProtectedHeader({ alg: "RS256" })
    .sign(privateKey);
  const pedir = (path, headers = {}, method = "GET") =>
    panel(
      new Request(new URL(path, origen), {
        method,
        headers: {
          "Cf-Access-Jwt-Assertion": token,
          "CF-Connecting-IP": "192.0.2.7",
          ...headers,
        },
      }),
      env,
      ahora,
      async () => publicKey,
    );
  const html = async (path) => (await pedir(path)).text();
  return { db, env, pedir, html };
}

export async function poblar(db, env) {
  const articulos = [
    "El principio",
    "Las aguas",
    "La luz",
    "El primer día",
    "El cielo",
    "La tierra",
    "El jardín",
  ];
  articulos.forEach((titulo, i) =>
    db
      .prepare("INSERT INTO articulos VALUES(?,?,?,?)")
      .run("/lectura-" + i + "/", "Génesis 1:" + (i + 1), titulo, env.DESDE),
  );
  const insertar = db.prepare(
    "INSERT INTO detalle VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
  );
  for (let i = 0; i < 100; i++) {
    const d = sumar("2030-04-18", -i);
    const n = i === 0 ? 37 : 26 + ((i * 17) % 49);
    for (let j = 0; j < n; j++) {
      const tipo = ["directo", "buscador", "interno", "ia", "otro"][j % 5];
      insertar.run(
        d + (j < 32 ? "T09:00:00" : "T13:30:00"),
        "/lectura-" + (j % 6) + "/",
        tipo === "interno" ? "/lectura-0/" : null,
        tipo,
        ["directo", "interno"].includes(tipo) ? null : tipo + ".invalid",
        ["CR", "MX", "AR"][j % 3],
        j % 3 ? "movil" : "escritorio",
        j % 2 ? "Safari" : "Firefox",
        +(tipo !== "interno"),
        +(j % 3 !== 0),
        +(j % 3 === 1),
        +(j % 5 === 1),
        +(j % 15 === 1),
      );
    }
    db.prepare("INSERT INTO finales VALUES(?,?,?)").run(d, "/lectura-0/", 4);
    db.prepare("INSERT INTO lecturas VALUES(?,?,?,?)").run(
      d,
      "/agentes/lectura-0/index.md",
      "GPTBot",
      2,
    );
  }
  await diaria(env, ahora);
}
