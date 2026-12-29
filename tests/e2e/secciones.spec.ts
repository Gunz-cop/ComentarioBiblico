import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";
import { rutasFijas } from "../../src/dominio/rutas.ts";

async function abrir(page: Page, versiculo: number) {
  await page.goto(rutasFijas.inicio);
  await page.locator(".directo").click();
  await page
    .locator("#v" + versiculo)
    .getByText("Comentario")
    .click();
  await expect(page.locator("h1")).toHaveText("Génesis 1:" + versiculo);
}
const muestras = [
  { versiculo: 1, preguntas: 4, versiones: 4, expresion: "En el principio" },
  { versiculo: 6, preguntas: 2, versiones: 5, expresion: "expansión" },
];

test.describe("sin JavaScript a 320 px", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  for (const { versiculo, preguntas, versiones, expresion } of muestras)
    test(
      "cuadro y traducciones en Génesis 1:" + versiculo,
      async ({ page, browserName }) => {
        await abrir(page, versiculo);
        const cuadro = page.locator(".originales + #cuadro");
        await expect(cuadro.locator("h2")).toHaveText("Quién lo lee cómo");
        const desplegables = cuadro.locator("details");
        await expect(desplegables).toHaveCount(preguntas);
        // La primera pregunta se lee sin tocar nada. Las demás se abren al pulsar.
        await expect(desplegables.first().locator("table")).toBeVisible();
        for (const otra of (await desplegables.all()).slice(1)) {
          await expect(otra.locator("table")).toBeHidden();
          await otra.locator("summary").click();
          await expect(otra.locator("table")).toBeVisible();
        }
        const ancho = async (selector: string) =>
          page
            .locator(selector)
            .evaluateAll((els) =>
              els.every(
                (el) =>
                  el.scrollWidth <= el.clientWidth &&
                  el.getBoundingClientRect().right <= innerWidth,
              ),
            );
        expect(await ancho("#cuadro table")).toBe(true);
        // Cada lectura del cuadro lleva a su texto completo, con el mismo número.
        const enlaces = await cuadro
          .locator("tbody a")
          .evaluateAll((els) =>
            els.map((a) => [
              (a as HTMLAnchorElement).hash,
              a.textContent!.trim().replace(/\s+/g, " "),
            ]),
          );
        for (const [ancla, texto] of enlaces)
          await expect(page.locator("#lecturas h4" + ancla)).toHaveText(texto);
        await expect(page.locator("#lecturas .pregunta")).toHaveCount(
          preguntas,
        );

        const seccion = page.locator("#preguntas + #traducciones");
        await expect(seccion.locator("h2")).toHaveText(
          "Por qué tu Biblia dice eso",
        );
        await expect(seccion.locator(".termino")).toHaveCount(1);
        const filas = seccion.locator(".versiones li");
        await expect(filas).toHaveCount(versiones);
        await expect(filas.first().locator("strong")).toHaveText(
          "«" + expresion + "»",
        );
        for (const biblia of await filas.locator("div").allTextContents())
          expect(biblia).toMatch(/\b(?:19|20)\d{2}\b.*\[\d+\]/s);
        expect(await ancho("#traducciones .versiones li")).toBe(true);
        for (const id of ["cuadro", "traducciones"]) {
          await expect(page.locator(`.indice a[href='#${id}']`)).toHaveCount(1);
          if (browserName === "chromium")
            await page.locator("#" + id).screenshot({
              path: `test-results/capturas/seccion-${id}-genesis-1-${versiculo}-320.png`,
            });
        }
      },
    );
  test("un artículo sin esos datos no muestra las secciones", async ({
    page,
  }) => {
    await abrir(page, 2);
    await expect(page.locator("#lecturas")).toHaveCount(1);
    await expect(page.locator("#cuadro, #traducciones")).toHaveCount(0);
  });
});

test("axe con todas las preguntas abiertas en claro y oscuro", async ({
  page,
}) => {
  test.slow();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const { versiculo } of muestras) {
      await abrir(page, versiculo);
      for (const width of [360, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await page
          .locator("#cuadro details")
          .evaluateAll((els) =>
            els.forEach((el) => ((el as HTMLDetailsElement).open = true)),
          );
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual(
          [],
        );
      }
    }
  }
});
