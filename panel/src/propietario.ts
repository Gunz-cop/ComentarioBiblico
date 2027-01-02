import {
  createRemoteJWKSet,
  jwtVerify,
  SignJWT,
  base64url,
  type JWTVerifyGetKey,
} from "jose";
import { pantalla } from "./pantallas.ts";
import { cookie, dia } from "./tiempo.ts";
import type { Env } from "./index.ts";

let remoto: { emisor: string; claves: JWTVerifyGetKey } | undefined;
async function autorizado(
  r: Request,
  env: Env,
  ahora: number,
  claves?: JWTVerifyGetKey,
) {
  const emisor = env.ACCESS_ISSUER;
  const token = r.headers.get("Cf-Access-Jwt-Assertion");
  if (
    !token ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(emisor) ||
    !env.ACCESS_AUD?.trim() ||
    env.ACCESS_AUD === "REEMPLAZAR"
  )
    return false;
  if (!remoto || remoto.emisor !== emisor)
    remoto = {
      emisor,
      claves: createRemoteJWKSet(new URL(emisor + "/cdn-cgi/access/certs"), {
        timeoutDuration: 3000,
      }),
    };
  const { payload } = await jwtVerify(token, claves ?? remoto.claves, {
    algorithms: ["RS256"],
    issuer: emisor,
    audience: env.ACCESS_AUD,
    requiredClaims: ["exp", "nbf", "sub"],
    currentDate: new Date(ahora),
  });
  return (
    typeof payload.sub === "string" && !!payload.sub && payload.type === "app"
  );
}
const codificar = (s: string) => new TextEncoder().encode(s);
function secreto(env: Env) {
  if (!env.FIRMA || codificar(env.FIRMA).length < 32)
    throw Error("Sin configurar");
  return codificar(env.FIRMA);
}
async function conexion(r: Request, env: Env) {
  const ip = r.headers.get("CF-Connecting-IP");
  if (!ip) return;
  const clave = await crypto.subtle.importKey(
    "raw",
    secreto(env),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return base64url.encode(
    new Uint8Array(
      await crypto.subtle.sign("HMAC", clave, codificar("conexion:" + ip)),
    ),
  );
}
async function aparato(r: Request, env: Env) {
  const marca = cookie(r.headers, "__Secure-propio");
  if (!marca) return;
  try {
    const { payload } = await jwtVerify(marca, secreto(env), {
      algorithms: ["HS256"],
    });
    return payload.sub;
  } catch {
    return;
  }
}

export async function propietario(r: Request, env: Env) {
  // Nunca enviar IP ni huellas de visitantes a D1, ni como parámetros de consulta.
  const { results } = await env.DB.prepare(
    "SELECT tipo,clave FROM exclusiones",
  ).all<{ tipo: string; clave: string }>();
  if (!results.length) return;
  const id = await aparato(r, env);
  const dispositivo = results.find(
    (x) => x.tipo === "aparato" && x.clave === id,
  );
  if (dispositivo) return dispositivo;
  if (results.some((x) => x.tipo === "conexion")) {
    const red = await conexion(r, env);
    return results.find((x) => x.tipo === "conexion" && x.clave === red);
  }
}

export async function panel(
  r: Request,
  env: Env,
  ahora: number,
  claves?: JWTVerifyGetKey,
) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy":
      "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  });
  const responder = (status: number) => new Response(null, { status, headers });
  const url = new URL(r.url);
  if (
    url.origin !== "https://panel." + env.DOMINIO ||
    !(await autorizado(r, env, ahora, claves).catch(() => false))
  )
    return responder(403);
  if (r.method === "GET") {
    if (url.pathname !== "/exclusiones")
      return pantalla(url, env, ahora, headers);
    try {
      const id = await aparato(r, env),
        red = await conexion(r, env);
      const {
        results: [estado],
      } = await env.DB.prepare(
        `
        SELECT EXISTS(SELECT 1 FROM exclusiones WHERE tipo='aparato' AND clave=?) aparato,
        EXISTS(SELECT 1 FROM exclusiones WHERE tipo='conexion' AND clave=?) conexion,
        (SELECT coalesce(sum(total),0) FROM excluidas WHERE dia=?) total`,
      )
        .bind(id ?? null, red ?? null, dia(ahora))
        .all<{ aparato: number; conexion: number; total: number }>();
      return Response.json(
        {
          aparato: !!estado.aparato,
          conexion: red ? !!estado.conexion : null,
          total: dia(ahora) >= env.DESDE ? estado.total : null,
        },
        { headers },
      );
    } catch {
      return responder(503);
    }
  }
  if (url.pathname !== "/exclusiones") return responder(404);
  if (
    r.headers.get("Origin") !== url.origin ||
    !["POST", "DELETE"].includes(r.method)
  )
    return responder(403);
  try {
    const tipo = url.searchParams.get("tipo");
    if (tipo !== "aparato" && tipo !== "conexion") return responder(400);
    const alta = r.method === "POST";
    const anterior =
      tipo === "aparato" ? await aparato(r, env) : await conexion(r, env);
    const clave = alta && tipo === "aparato" ? crypto.randomUUID() : anterior;
    if (!clave) return responder(400);
    if (tipo === "aparato") {
      const valor = alta
        ? await new SignJWT({ sub: clave })
            .setProtectedHeader({ alg: "HS256" })
            .sign(secreto(env))
        : "";
      headers.set(
        "Set-Cookie",
        "__Secure-propio=" +
          valor +
          "; Domain=" +
          env.DOMINIO +
          "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" +
          (alta ? 31536000 : 0),
      );
    }
    const cambios = [];
    if (anterior && (!alta || tipo === "aparato"))
      cambios.push(
        env.DB.prepare("DELETE FROM exclusiones WHERE tipo=? AND clave=?").bind(
          tipo,
          anterior,
        ),
      );
    if (alta)
      cambios.push(
        env.DB.prepare("INSERT OR IGNORE INTO exclusiones VALUES(?,?)").bind(
          tipo,
          clave,
        ),
      );
    await env.DB.batch(cambios);
    return responder(204);
  } catch {
    headers.delete("Set-Cookie");
    return responder(503);
  }
}
