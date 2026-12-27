import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("la portada entrega el título y el contenido principal", async ({
    page,
  }) => {
    const respuesta = await page.goto("/");
    expect(respuesta?.ok()).toBe(true);
    await expect(page).toHaveTitle("Comentario Bíblico");
    await expect(
      page
        .getByRole("main")
        .getByRole("heading", { level: 1, name: "Comentario Bíblico" }),
    ).toBeVisible();
    await expect(page.locator("script")).toHaveCount(0);
  });
});

test("axe no detecta infracciones en la portada", async ({ page }) => {
  await page.goto("/");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
