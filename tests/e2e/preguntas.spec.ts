import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { glob, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { copiarSitio } from "../fixtures/copiar-sitio.ts";
import { anexoA, fuente } from "../fixtures/f1a/datos.ts";

// Compila el artículo de prueba en una copia privada, sin tocar los borradores ni dist.
test("preguntas visibles e indexadas en móvil y escritorio con axe", async ({
  page,
}) => {
  test.setTimeout(60000);
  const raiz = await mkdtemp(".dist-verificacion-");
  try {
    await copiarSitio(raiz);
    const guardar = (ruta: string, dato: unknown) =>
      writeFile(join(raiz, ruta + ".json"), JSON.stringify(dato));
    const final = "genesis-1-31-prueba-preguntas";
    const pregunta = {
      subtitulo: "¿Por qué se dice así?",
      texto: "Respuesta de prueba.",
      tipo: "linguistica",
      fuentes: [{ id: fuente.id }],
    };
    await guardar("data/fuentes/fixture", fuente);
    await guardar("content/fichas/Gen.1.31", {
      pagina: "Gen.1.31",
      final,
      titulo: "Artículo de prueba",
      descripcion: "Prueba de preguntas.",
      principal: "preguntas",
      estado: "borrador",
      revisadoPor: null,
      fechaRevision: null,
      huellaRevisada: null,
    });
    await guardar("content/comentarios/Gen.1.31", {
      ...anexoA,
      ancla: "Gen.1.31",
      secciones: { ...anexoA.secciones, preguntas: [pregunta] },
    });
    execFileSync("npm", ["run", "build"], {
      cwd: raiz,
      env: {
        ...process.env,
        SITIO_MODO: "test",
        SITIO_URL: "https://example.invalid",
      },
    });
    const [archivo] = await Array.fromAsync(
      glob("**/" + final + "/index.html", { cwd: join(raiz, "dist") }),
    );
    const ruta = "/" + archivo.replace(/index\.html$/, "");
    const body = await readFile(join(raiz, "dist", archivo));
    await page.route(ruta, (route) =>
      route.fulfill({ contentType: "text/html", body }),
    );
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(ruta);
      const enlace = page.locator(".indice a[href='#preguntas']");
      await expect(enlace).toHaveText("Preguntas frecuentes");
      await enlace.click();
      const bloque = page.locator("#explicacion + #preguntas:target");
      await expect(bloque.locator("h2")).toHaveText("Preguntas frecuentes");
      await expect(
        bloque.getByRole("heading", { name: pregunta.subtitulo }),
      ).toBeVisible();
      await expect(bloque.getByText(pregunta.texto)).toBeVisible();
      await expect(bloque.locator("details")).toHaveCount(0);
      await expect(bloque.locator(".llamada")).toHaveAttribute(
        "href",
        "#fuente1",
      );
      expect(await page.content()).not.toContain("FAQPage");
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
  } finally {
    await rm(raiz, { recursive: true, force: true });
  }
});

test("Génesis 1:1 muestra la respuesta justo después de la pregunta y conserva las atribuciones en otras lecturas", async ({
  page,
}) => {
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.locator(".directo").click();
    await page.locator("#v1").getByText("Comentario").click();
    await expect(page.locator("h1")).toHaveText("Génesis 1:1");
    await page.getByRole("link", { name: "Preguntas frecuentes" }).click();
    const bloque = page.locator("#explicacion + #preguntas:target");
    await expect(bloque.locator("h2")).toHaveText("Preguntas frecuentes");
    await expect(bloque.locator("h3")).toHaveCount(4);
    await expect(bloque.locator("h3 + p")).toHaveCount(4);
    await expect(bloque.locator(".atribucion, details")).toHaveCount(0);
    await expect(
      bloque.getByRole("heading", { name: "¿Quién creó a Dios?" }),
    ).toBeVisible();
    const respuesta = bloque.locator("p").first();
    await expect(respuesta).toBeVisible();
    await expect(respuesta).toContainText("Teófilo de Antioquía");
    await expect(
      page
        .locator("#lecturas .atribucion")
        .filter({ hasText: "Teófilo de Antioquía" }),
    ).toBeVisible();
    expect(await page.content()).not.toContain("FAQPage");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});
