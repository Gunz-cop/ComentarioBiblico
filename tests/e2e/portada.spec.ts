import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import { globSync } from "node:fs";
import { rutasFijas } from "../../src/dominio/rutas.ts";

const archivos = globSync("**/*.html", { cwd: "dist" }).map(
  (f) => "/" + f.replace(/index\.html$/, ""),
);
test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 360, height: 800 } });
  test("enlaces y anclas desde Inicio a los 138 versículos", async ({
    page,
    baseURL,
  }) => {
    const visitar = new Set<string>([rutasFijas.inicio]);
    const ids = new Map<string, string[]>();
    const enlaces: URL[] = [];
    const versos = new Set<string>();
    for (const ruta of visitar) {
      expect(archivos).toContain(ruta);
      expect((await page.goto(ruta))?.ok()).toBe(true);
      ids.set(
        ruta,
        await page.locator("[id]").evaluateAll((els) => els.map((el) => el.id)),
      );
      for (const enlace of await page
        .locator("a[href]")
        .evaluateAll((els) => els.map((a) => (a as HTMLAnchorElement).href))) {
        const url = new URL(enlace);
        if (url.origin !== baseURL) continue;
        visitar.add(url.pathname);
        enlaces.push(url);
      }
      for (const v of await page
        .locator("article")
        .evaluateAll((els) =>
          els.map((el) => ({
            osis: el.dataset.osis,
            id: el.id,
            href: el.querySelector("a")?.hash,
            texto: el.querySelector(".verso")?.textContent,
          })),
        )) {
        expect(v.id).toBe("v" + v.osis?.split(".").at(-1));
        expect(v.href).toBe("#" + v.id);
        expect(v.texto).toBeTruthy();
        versos.add(v.osis!);
      }
      if (ruta === rutasFijas.inicio) visitar.add(rutasFijas.noEncontrado);
    }
    expect(versos.size).toBe(138);
    expect(visitar.size).toBe(archivos.length);
    for (const url of enlaces)
      if (url.hash)
        expect(ids.get(url.pathname), url.href).toContain(
          decodeURIComponent(url.hash.slice(1)),
        );
  });
  test("teclado, foco y orden hebreo", async ({ page }) => {
    await page.goto(rutasFijas.inicio);
    await page.locator(".directo").click();
    const botones = page.locator(".abrir");
    await expect(botones).toHaveCount(5);
    for (const [i, boton] of (await botones.all()).entries()) {
      await boton.focus();
      await page.keyboard.press("Enter");
      const ficha = page.locator("[popover]:popover-open");
      const cerrar = ficha.locator("button");
      await expect(cerrar).toBeFocused();
      const texto = await ficha
        .locator(".original[lang=he][dir=rtl]")
        .innerText();
      expect(texto).not.toMatch(/[\u0591-\u05af]/u);
      const palabras = await ficha
        .locator("ol[dir=rtl] li [lang=he][dir=rtl]")
        .allTextContents();
      expect(palabras.join(" ")).toBe(
        texto.replace(/[׀׃]/gu, "").replaceAll("־", " ").trim(),
      );
      if (i === 0) expect(texto).toMatch(/^בְּרֵאשִׁית .*׃$/u);
      expect(
        await ficha.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      await page.keyboard.press(i % 2 ? "Escape" : "Enter");
      await expect(ficha).toHaveCount(0);
      await expect(boton).toBeFocused();
    }
  });
});
test("recuerda el tema", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(rutasFijas.inicio);
  await page.locator(".tema").click();
  await page.locator(".directo").click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
});
for (const colorScheme of ["light", "dark"] as const) {
  test("axe y capturas en " + colorScheme, async ({ page, browserName }) => {
    test.setTimeout(180000);
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const ruta of archivos) {
      await page.goto(ruta);
      const nombre = ruta.split("/").filter(Boolean).at(-1) ?? "inicio";
      for (const width of [360, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate(() => document.fonts.ready);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          ruta,
        ).toBe(width);
        const captura = async (sufijo = "") => {
          if (browserName === "chromium")
            await page.screenshot({
              path: `test-results/capturas/${nombre}-${width}-${colorScheme}${sufijo}.png`,
              fullPage: !sufijo,
              animations: "disabled",
            });
        };
        const axe = async () => {
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect
            .soft(
              violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
              ruta,
            )
            .toEqual([]);
        };
        await captura();
        await axe();
        if (await page.locator(".abrir").count()) {
          await page.locator(".abrir").first().click();
          await captura("-hebreo");
          await axe();
          await page.keyboard.press("Escape");
        }
      }
    }
  });
}
