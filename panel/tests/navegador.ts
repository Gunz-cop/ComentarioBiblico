// Datos inventados. El navegador habla exclusivamente con el Worker en memoria.
import test from "node:test";
import assert from "node:assert/strict";
import { chromium, webkit } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { ejemplo, origen, poblar } from "./ejemplo.ts";

for (const [nombre, ruta] of Object.entries({
  escritorio: "/",
  visitas: "/visitas",
  articulos: "/articulos",
  ficha: "/articulos?ruta=%2Flectura-0%2F",
  ajustes: "/ajustes",
})) {
  test("P-CA14 · " + nombre, async (t) => {
    const { db, env, pedir } = await ejemplo(t);
    await poblar(db, env);
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errores = [];
    page.on("pageerror", (err) => errores.push(err.message));
    page.on("console", (m) => {
      if (m.type() === "error") errores.push(m.text());
    });
    const peticiones = [];
    await context.route("**/*", async (route) => {
      const r = route.request();
      if (new URL(r.url()).origin !== origen) {
        errores.push(r.url());
        return route.abort();
      }
      const headers = await r.allHeaders();
      // Simula la primera navegación tras volver de Access.
      if (r.isNavigationRequest()) delete headers.cookie;
      peticiones.push({ url: r.url(), headers, method: r.method() });
      const res = await pedir(r.url(), headers, r.method());
      const cuerpo = await res.text();
      await route.fulfill({
        status: res.status,
        headers: Object.fromEntries(res.headers),
        body: cuerpo,
      });
    });
    await page.goto(origen + ruta);
    if (nombre === "ajustes")
      await page.waitForSelector("[data-tipo][aria-pressed]");
    assert.ok(await page.locator("section").count());
    await page.keyboard.press("Tab");
    assert.equal(
      await page.evaluate(() => document.activeElement.tagName),
      "A",
    );
    await page.keyboard.press("Shift+Tab");
    await page.locator("header").evaluate((el) => {
      const marca = document.createElement("b");
      marca.textContent = "Datos inventados";
      el.prepend(marca);
    });
    for (const width of [360, 1280])
      for (const colorScheme of ["light", "dark"]) {
        await page.setViewportSize({ width, height: 800 });
        await page.emulateMedia({ colorScheme });
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth),
          width,
        );
        const axe = await new AxeBuilder({ page }).analyze();
        assert.deepEqual(
          axe.violations
            .filter((v) => ["serious", "critical"].includes(v.impact))
            .map((v) => [v.id, v.nodes.map((n) => n.target)]),
          [],
        );
        await page.screenshot({
          path:
            "test-results/capturas/" +
            nombre +
            "-" +
            width +
            "-" +
            colorScheme +
            ".png",
          fullPage: true,
        });
      }
    await page.setViewportSize({ width: 360, height: 780 });
    if (nombre === "visitas") {
      for (const n of [14, 30, 90, 7]) {
        await page.getByText(n + " días", { exact: true }).click();
        assert.equal(await page.locator(".valor").count(), n);
      }
      await page.locator("#ampliar").focus();
      await page.keyboard.press("Enter");
      await page.waitForSelector("dialog[open] .visor");
      await page.keyboard.press("Escape");
      await page.getByRole("searchbox").fill("Safari");
      assert.equal(await page.locator("[data-item]:visible").count(), 1);
    }
    if (nombre === "articulos") {
      await page.locator(".articulo").first().focus();
      await page.keyboard.press("Enter");
      await page.getByText("Llegaron al final").waitFor();
    }
    if (nombre === "escritorio" || nombre === "ficha") {
      await page.locator("summary").focus();
      await page.keyboard.press("Enter");
      await page.waitForSelector("details[open]");
    }
    if (nombre === "ajustes") {
      for (const tipo of ["aparato", "conexion"]) {
        const selector = '[data-tipo="' + tipo + '"]';
        await page.locator(selector).focus();
        await page.keyboard.press("Enter");
        await page.waitForSelector(selector + "[aria-pressed=true]");
        await page.reload();
        await page.waitForSelector(selector + "[aria-pressed=true]");
        await page.locator(selector).click();
        await page.waitForSelector(selector + "[aria-pressed=false]");
      }
      assert.ok(
        peticiones.some(
          (r) =>
            r.url.endsWith("/exclusiones") &&
            r.headers.cookie?.includes("__Secure-propio"),
        ),
      );
      assert.deepEqual(
        peticiones
          .filter((r) => r.method !== "GET")
          .map((r) => [r.method, r.headers.origin]),
        ["POST", "DELETE", "POST", "DELETE"].map((m) => [m, origen]),
      );
      env.DB = null;
      await page.reload();
      await page
        .locator("output")
        .filter({ hasText: "No disponible" })
        .waitFor();
      assert.match(errores.pop(), /503/);
    }
    assert.deepEqual(errores, []);
  });
}

// Con Referrer-Policy: no-referrer, WebKit distingue el modo por defecto
// de fetch del modo same-origin al construir la cabecera Origin.
test("P-CA13 · WebKit conserva Origin sin enviar Referer", async (t) => {
  const { pedir } = await ejemplo(t);
  const browser = await webkit.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const cambios = [];
  await page.route("**/*", async (route) => {
    const r = route.request(),
      headers = await r.allHeaders();
    const res = await pedir(r.url(), headers, r.method());
    if (r.method() !== "GET")
      cambios.push([r.method(), headers.origin, headers.referer, res.status]);
    await route.fulfill({
      status: res.status,
      headers: Object.fromEntries(res.headers),
      body: await res.text(),
    });
  });
  await page.goto(origen + "/ajustes");
  const boton = page.locator('[data-tipo="conexion"]');
  for (const activo of [true, false]) {
    await boton.click();
    await page.waitForSelector(
      '[data-tipo="conexion"][aria-pressed="' + activo + '"]',
      { timeout: 5000 },
    );
  }
  assert.deepEqual(
    cambios,
    ["POST", "DELETE"].map((m) => [m, origen, undefined, 204]),
  );
});
