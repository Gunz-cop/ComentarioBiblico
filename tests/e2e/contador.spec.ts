import { test, expect } from "@playwright/test";

test("P-CA3: el comentario funciona si se cae el contador", async ({
  page,
}) => {
  const eventos: string[] = [];
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.route("**/api/visita", (route) => {
    expect(route.request().headers().origin).toBe(new URL(page.url()).origin);
    eventos.push(route.request().postDataJSON().evento);
    return route.abort();
  });
  await page.goto(
    "/antiguo-testamento/genesis/genesis-1-la-creacion/genesis-1-1-en-el-principio/",
  );
  await page.addScriptTag({ path: "src/visita.js" });
  await expect.poll(() => eventos).toEqual(["vista"]);
  await page.locator("[data-final-comentario]").scrollIntoViewIfNeeded();
  await expect.poll(() => eventos).toEqual(["vista", "fin"]);
  await page.locator(".pieza footer a").click();
  await expect(page).toHaveURL(/#inicio$/);
  expect(errores).toEqual([]);
});
