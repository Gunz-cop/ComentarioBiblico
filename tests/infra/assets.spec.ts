import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { URL_CANONICA } from "../../src/dominio/identidad.ts";

const preview = process.env.SITIO_MODO === "preview";
const articulo =
  "/antiguo-testamento/genesis/genesis-1-la-creacion/genesis-1-1-en-el-principio/";
const indice = "/agentes/v1/indice.json";
const markdown = "/agentes" + articulo + "index.md";

test("Wrangler sirve las cabeceras, la barra final y la 404 propia", async ({
  request,
}) => {
  async function pedir(ruta: string, estado = 200) {
    const respuesta = await request.get(ruta, { maxRedirects: 0 });
    expect(respuesta.status(), ruta).toBe(estado);
    const h = respuesta.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"]).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
    expect(h["content-security-policy"]).toBe(
      "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    );
    expect(h["x-robots-tag"], ruta).toBe(
      preview || [indice, markdown, "/build.json"].includes(ruta)
        ? "noindex"
        : undefined,
    );
    return respuesta;
  }

  const inicio = await (await pedir("/")).text();
  const css = inicio.match(
    /rel="stylesheet" href="(\/_astro\/[^"]+\.css)"/,
  )![1];
  expect((await pedir(css)).headers()["cache-control"]).toBe(
    "public, max-age=31556952, immutable",
  );
  await pedir("/tema.js");
  await pedir(articulo);
  expect((await pedir(articulo.slice(0, -1), 307)).headers().location).toBe(
    articulo,
  );
  expect(await (await pedir("/no-existe/", 404)).text()).toBe(
    readFileSync("dist/404.html", "utf8"),
  );
  const manifiesto = await pedir("/build.json");
  expect(manifiesto.headers()["cache-control"]).toBe("no-store");
  expect((await manifiesto.json()).modo).toBe(
    process.env.SITIO_MODO ?? "produccion",
  );
  if (preview) {
    for (const ruta of [
      indice,
      markdown,
      "/sitemap-index.xml",
      "/sitemap-0.xml",
    ])
      await pedir(ruta, 404);
    expect(inicio).toContain('name="robots" content="noindex"');
    return;
  }
  expect((await pedir(indice)).headers()["content-type"]).toBe(
    "application/json",
  );
  const h = (await pedir(markdown)).headers();
  expect(h["content-type"]).toBe("text/markdown; charset=utf-8");
  expect(h.link).toBe(`<${URL_CANONICA}${articulo}>; rel="canonical"`);
});

test("el tema sigue al sistema y recuerda la elección sin bloqueos CSP", async ({
  page,
}) => {
  // En este ensayo local solo está el Worker estático. La CSP sigue activa.
  await page.route("**/api/visita", (route) => route.fulfill({ status: 204 }));
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errores.push(msg.text());
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      console.error(e.violatedDirective, e.blockedURI),
    );
  });
  const raiz = page.locator("html");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(raiz).toHaveAttribute("data-tema", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(raiz).toHaveAttribute("data-tema", "light");
  await page
    .getByRole("button", { name: "Cambiar tema claro u oscuro" })
    .click();
  await expect(raiz).toHaveAttribute("data-tema", "dark");
  await page.goto(articulo);
  await expect(raiz).toHaveAttribute("data-tema", "dark");
  await page.evaluate(() => document.fonts.ready.then(() => true));
  expect(errores).toEqual([]);
});
