// Datos inventados y reloj fijo en Costa Rica.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ejemplo, ahora, origen } from "./ejemplo.ts";
import { datos } from "../src/datos.ts";
import { csv } from "../src/formato.ts";
import { publicar } from "../src/publicar.ts";
import { sumar } from "../src/tiempo.ts";

const paginas = [
  "/",
  "/visitas",
  "/articulos",
  "/articulos?ruta=/a/",
  "/ajustes",
];
test("P-CA13 · todas las rutas exigen Access antes de leer D1", async (t) => {
  const { pedir, env } = await ejemplo(t);
  const spy = t.mock.method(env.DB, "prepare");
  for (const path of [
    ...paginas,
    "/exclusiones",
    "/visitas.csv",
    "/panel.css",
    "/panel.js",
  ]) {
    for (const token of ["", "no-valido"]) {
      const r = await pedir(path, { "Cf-Access-Jwt-Assertion": token });
      assert.equal(r.status, 403);
      assert.equal(r.body, null);
    }
    assert.equal((await pedir("https://example.invalid" + path)).status, 403);
  }
  for (const method of ["POST", "DELETE"])
    for (const Origin of ["null", "https://example.invalid", ""])
      assert.equal(
        (await pedir("/exclusiones?tipo=conexion", { Origin }, method)).status,
        403,
      );
  assert.equal(spy.mock.callCount(), 0);
  assert.doesNotMatch(readFileSync("wrangler.jsonc", "utf8"), /"assets"/);
  for (const path of [
    ...paginas,
    "/panel.js",
    "/panel.css",
    "/visitas.csv",
    "/exclusiones",
  ]) {
    const r = await pedir(path);
    assert.equal(r.status, 200);
    const csp = r.headers.get("content-security-policy");
    for (const rule of [
      "default-src 'none'",
      "frame-ancestors 'none'",
      "script-src 'self'",
      "style-src 'self'",
    ])
      assert.ok(csp.includes(rule));
    assert.doesNotMatch(csp, /unsafe|https:|data:/);
    assert.equal(r.headers.get("referrer-policy"), "no-referrer");
    assert.match(r.headers.get("cache-control"), /no-store/);
    if (paginas.includes(path))
      assert.doesNotMatch(
        await r.text(),
        /<style| style=|<script(?! defer src=)| on\w+=/i,
      );
  }
  assert.equal(
    (await pedir("/exclusiones?tipo=conexion", { Origin: origen }, "POST"))
      .status,
    204,
  );
  assert.deepEqual(await (await pedir("/exclusiones")).json(), {
    aparato: false,
    conexion: true,
    total: 0,
  });
});

test("D1 caída · se abre cada pantalla sin sustituir por cero", async (t) => {
  const { html, pedir, env } = await ejemplo(t);
  env.DB = null;
  for (const path of paginas)
    assert.match(await html(path), /<h1>.*No disponible/s);
  for (const path of ["/visitas.csv", "/exclusiones"])
    assert.equal((await pedir(path)).status, 503);
});

test("P-CA15 · comparación a la misma hora, semana anterior, cero, DESDE y huecos", async (t) => {
  const { db, env, html } = await ejemplo(t);
  db.exec(`INSERT INTO vistas VALUES('2030-04-17','total','',6),('2030-04-10','total','',4);
 INSERT INTO detalle VALUES('2030-04-17T13:30:01','/',null,'directo',null,null,null,null,1,1,1,1,1),
 ('2030-04-18T13:30:00','/',null,'interno',null,null,null,null,0,0,0,0,0)`);
  let s = await html("/");
  assert.match(s, /\+1 vista<\/b><small>Ayer a esta hora/);
  assert.match(s, /\+50 %<\/b><small>Hace una semana/);
  db.exec(
    "UPDATE detalle SET hora='2030-04-17T13:30:00' WHERE hora LIKE '2030-04-17%'",
  );
  assert.match(await html("/"), /0 %<\/b><small>Ayer a esta hora/);
  env.DESDE = "2030-04-11";
  assert.match(await html("/"), /No disponible<\/b><small>Hace una semana/);
  db.exec("DELETE FROM vistas WHERE dia='2030-04-17'");
  s = await html("/");
  assert.match(s, /No disponible<\/b><small>Ayer a esta hora/);
  assert.match(s, /Fallos del contador<\/span><b>7</);
  assert.match(await html("/visitas"), /faltan 6 días/);
  assert.match(await html("/visitas.csv"), /"2030-04-17","No disponible"/);
});

test("P-CA15 · artículo sin vistas, base cerrada compartida, destinos, IA y retención", async (t) => {
  const { db, env, html } = await ejemplo(t);
  db.exec(`INSERT INTO articulos VALUES('/a/','A','Leído','2030-04-17'),('/b/','B','Sin leer','2030-04-17');
 INSERT INTO vistas VALUES('2030-04-17','total','',5),('2030-04-17','ruta','/a/',5);
 INSERT INTO detalle VALUES('2030-04-18T09:00:00','/a/',null,'ia',null,'CR',null,null,1,1,1,1,1);
 INSERT INTO finales VALUES('2030-04-17','/a/',3),('2030-04-18','/a/',1),('2030-04-16','/a/',10);
 INSERT INTO pasos VALUES('2030-04-17','/a/','/b/',2);
 INSERT INTO lecturas VALUES('2030-04-17','/agentes/a/index.md','GPTBot',8)`);
  assert.match(await html("/articulos"), /Sin leer<\/small><\/span><b>0/);
  const ficha = "/articulos?ruta=/a/";
  const s = await html(ficha);
  for (const texto of [
    "6</strong> vistas",
    "3 de 5",
    "2 de 5",
    "/b/",
    "GPTBot",
    "Desde una IA",
    "CR</span>",
  ])
    assert.ok(s.includes(texto), texto);
  env.DESDE = "2029-03-17";
  assert.match(await html(ficha), /Desde una IA/);
  db.exec("UPDATE articulos SET primera='2029-03-17'");
  assert.match(await html(ficha), /Países<\/h2>No disponible/);
});

test("Series · 7 cierres consecutivos, llegada sin internos, personas naturales", async (t) => {
  const { db, env, html } = await ejemplo(t);
  for (let i = 1; i <= 7; i++)
    db.prepare("INSERT INTO vistas VALUES(?,'total','',?)").run(
      sumar("2030-04-18", -i),
      i,
    );
  db.exec(`INSERT INTO vistas VALUES('2030-04-16','procedencia','interno',1);
 INSERT INTO personas VALUES('dia','2030-04-17',1,0);
 INSERT INTO detalle VALUES('2030-04-16T08:00:00','/',null,'directo',null,null,null,null,1,1,1,1,1),
 ('2030-04-18T08:00:00','/',null,'directo',null,null,null,null,1,1,0,0,0)`);
  const d = await datos(env, ahora);
  assert.deepEqual(
    d.serie("2030-04-16", d.hoy).map((p) => [p.media, p.llegadas]),
    [
      [undefined, 1],
      [4, 1],
      [undefined, 1],
    ],
  );
  assert.equal((await d.personas("semana", d.semana, d.hoy)).total, 1);
  assert.equal((await d.personas("dia", d.ayer, d.ayer)).nuevas, 0);
  assert.doesNotMatch(await html("/visitas?dias=30"), /personas (en|de) 30/i);
});

test("Escape HTML y CSV contra fórmulas, separadores y comillas", async (t) => {
  const { db, html } = await ejemplo(t);
  db.exec(`INSERT INTO articulos VALUES('/<ruta>/','<cita>','<titulo>','2030-01-01');
 INSERT INTO detalle VALUES('2030-04-18T09:00:00','/<ruta>/',null,'otro','=1+1<dominio>',null,null,null,1,1,1,1,1)`);
  for (const path of [
    "/articulos",
    "/articulos?ruta=/%3Cruta%3E/",
    "/visitas",
  ]) {
    const s = await html(path);
    assert.match(s, /&lt;/);
    assert.doesNotMatch(s, /<(titulo|ruta|cita|dominio)>/);
  }
  assert.ok((await html("/visitas.csv")).includes("'=1+1<dominio>"));
  for (const v of ["=", "+", "-", "@", "\t=", " \n+", "\ufeff@"])
    assert.ok(csv([[v + '",']]).startsWith("\ufeff\"'"));
  assert.equal(csv([['a"b']]), '\ufeff"a""b"');
});

const inicio = "2030-04-01";
const google = Array.from({ length: 10 }, (_, i) => ({
  publicado: sumar(inicio, 1 + (i % 4)),
  demoraDias: i < 7 ? 1 : 2,
}));
function semanas(valores = [23, 20, 20, 20, 19, 19, 19]) {
  return new Map(
    Array.from({ length: 56 }, (_, i) => [sumar(inicio, i), valores[i % 7]]),
  );
}
const incompletas = semanas();
incompletas.delete(sumar(inicio, 4));
for (const [nombre, mapa, plazos, falta] of [
  ["semanas", incompletas, google, "8 semanas"],
  ["llegadas", semanas([19, 19, 19, 19, 19, 19, 19]), google, "20 llegadas"],
  [
    "artículos",
    semanas(),
    [...google.slice(1), { publicado: inicio, demoraDias: 0 }],
    "10 artículos",
  ],
  [
    "fechas",
    semanas(),
    google.map((a) => ({ ...a, publicado: sumar(inicio, 2) })),
    "4 fechas",
  ],
])
  test("P-CA16 · mínimo de " + nombre, () => {
    const r = publicar(mapa, plazos, inicio);
    assert.equal(r.respuesta, "Todavía no se sabe");
    assert.ok(r.falta.join().includes(falta));
  });
test("P-CA16 · mínimos exactos, 15 %, cuartil superior y margen de tres días", () => {
  assert.equal(publicar(semanas(), google, inicio).respuesta, "sábado");
  const plazos = (n) =>
    google.map((a, i) => ({ ...a, demoraDias: i < 7 ? 1 : n }));
  assert.equal(publicar(semanas(), plazos(4), inicio).respuesta, "jueves");
  assert.equal(
    publicar(semanas(), plazos(5), inicio).respuesta,
    "Publica con margen, el día da igual",
  );
  assert.equal(
    publicar(semanas([22, 20, 20, 20, 20, 19, 19]), plazos(5), inicio)
      .respuesta,
    "Da igual",
  );
});
test("P-CA16 · mediana semanal normalizada y frecuencia entre los dos primeros", () => {
  const m = semanas();
  for (let i = 0; i < 8; i++) {
    const fila = [30, 20, 20, 20, 20, 20, 20];
    fila[1 + (i % 6)] = fila[1 + ((i + 1) % 6)] = 31;
    fila.forEach((v, j) => m.set(sumar(inicio, 7 * i + j), v * (i + 1)));
  }
  assert.equal(publicar(m, google, inicio).respuesta, "Da igual");
  for (let i = 0; i < 4; i++) m.set(sumar(inicio, 7 * i), 35 * (i + 1));
  assert.equal(publicar(m, google, inicio).respuesta, "sábado");
});
