import { chromium, firefox, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
process.chdir(import.meta.dirname);
const cap = new URL("final-capitulo.html", import.meta.url).href;
const comentario = new URL("final-comentario.html", import.meta.url).href;
const portales = ["inicio", "antiguo-testamento", "genesis"].map(
  (n) => new URL("hub-" + n + ".html", import.meta.url).href,
);
async function geometria(p) {
  await expect
    .poll(() => p.evaluate(() => document.fonts.status))
    .toBe("loaded");
  const errores = await p.evaluate(() => {
    const fallos = [];
    for (const e of document.querySelectorAll(
      "html,[popover],.palabra,a,button,summary,label",
    )) {
      if (!e.checkVisibility()) continue;
      const { width, height } = e.getBoundingClientRect();
      if (e.matches("a,button,summary,label") && (width < 44 || height < 44))
        fallos.push([e.outerHTML.slice(0, 60), width, height]);
      if (e.scrollWidth > e.clientWidth + 1)
        fallos.push([e.tagName, e.className, e.scrollWidth, e.clientWidth]);
    }
    return fallos;
  });
  assert.deepEqual(errores, []);
}
async function probar(b, url, width, colorScheme) {
  const nombre = url.split("/").pop().replace(".html", "");
  const chrome = b.browserType() === chromium;
  const p = await b.newPage({
    viewport: { width, height: width === 360 ? 800 : 900 },
    javaScriptEnabled: false,
    reducedMotion: "reduce",
    colorScheme,
  });
  p.setDefaultTimeout(5000);
  const recursos = new Set();
  p.on("request", (r) => recursos.add(r.url()));
  await p.goto(url);
  const peso = () =>
    [...recursos].reduce((n, r) => n + statSync(new URL(r)).size, 0);
  async function capturar(estado) {
    await geometria(p);
    if (chrome && [360, 1280].includes(width)) {
      await p.mouse.move(0, 0);
      const ruta =
        "capturas/" +
        nombre +
        "-" +
        width +
        "-" +
        (colorScheme === "dark" ? "oscuro" : "claro");
      await p.screenshot({ path: ruta + "-" + estado + ".png" });
      if (estado === "cerrado")
        await p.screenshot({ fullPage: true, path: ruta + "-completo.png" });
    }
  }
  await capturar("cerrado");
  const inicial = peso();
  if (chrome && colorScheme === "light") console.log(nombre, width, inicial);
  const nivel = portales.indexOf(url);
  if (nivel >= 0) {
    assert.equal(await p.locator(".tarjeta").count(), [3, 39, 50][nivel]);
    assert.equal(await p.locator("a.tarjeta").count(), [1, 1, 5][nivel]);
    assert.equal(
      await p.locator(".directorio small").count(),
      [1, 4, 1][nivel],
    );
    assert.ok((await p.locator(".tarjeta").first().boundingBox()).y < 500);
    await p.locator("a.tarjeta").first().click();
    await expect(p).toHaveURL(portales[nivel + 1] ?? cap);
    await p.close();
    return;
  }
  assert.equal(
    await p
      .locator("body")
      .evaluate((el) => /[\u0591-\u05af]/u.test(el.textContent)),
    false,
  );
  if (url === comentario) {
    assert.equal(await p.locator(".desglose li").count(), 7);
    assert.ok(
      await p
        .locator("dt")
        .last()
        .evaluate(
          (e) =>
            e.clientHeight < parseFloat(getComputedStyle(e).lineHeight) * 1.1,
        ),
    );
  }
  const botones = p.locator(".abrir");
  assert.equal(await botones.count(), url === cap ? 5 : 1);
  for (const boton of await botones.all()) {
    await boton.click();
    const panel = p.locator(":popover-open");
    await expect(panel).toBeVisible();
    const ref = await panel.getAttribute("id");
    const texto = p.locator(
      url === cap ? "#v" + ref.slice(1) + " .verso" : "blockquote",
    );
    assert.equal(
      (await panel.locator(".espanol").innerText()).trim(),
      (await texto.innerText()).trim(),
    );
    if (ref === "f1") await capturar("abierto");
    await panel.locator(".palabra summary").first().press("Enter");
    await expect(panel.locator(".analisis").first()).toBeVisible();
    await geometria(p);
    await p.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
  }
  if (chrome && width === 360)
    console.log(
      nombre,
      colorScheme,
      inicial,
      peso(),
      [...recursos].map((r) => r.split("/").pop()),
    );
  if (url === cap) {
    assert.equal(await p.locator(".verso").count(), 31);
    assert.equal(await p.locator(".acciones").count(), 5);
    assert.equal(await p.locator(".nota-texto").count(), 0);
    await p.locator(".comentar").click();
    await expect(p).toHaveURL(comentario);
  } else {
    for (const n of [1, 2, 3]) {
      await p.locator("#nota" + n).click();
      await expect(p).toHaveURL(comentario + "#fuente" + n);
      await p.locator("#fuente" + n + " a").click();
      await expect(p).toHaveURL(comentario + "#nota" + n);
    }
    await p.locator("footer a").last().click();
    await expect(p).toHaveURL(cap + "#v2");
  }
  assert.ok([...recursos].every((s) => s.startsWith("file:")));
  await p.close();
}
async function auditar(b, url, width, colorScheme) {
  const p = await b.newPage({
    reducedMotion: "reduce",
    viewport: { width, height: 900 },
    colorScheme,
  });
  await p.goto(url);
  await p.addScriptTag({ path: "../../node_modules/axe-core/axe.min.js" });
  for (const abierto of [false, true]) {
    if (abierto) {
      if (portales.includes(url)) break;
      await p.locator(".abrir").first().click();
      await p.locator(".palabra summary").first().click();
    }
    const resultados = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
          },
        })
      ).violations.map((v) => [v.id, v.nodes[0].failureSummary]),
    );
    assert.deepEqual(resultados, []);
  }
  await p.close();
}
for (const motor of [chromium, firefox]) {
  const b = await motor.launch();
  try {
    for (const url of [...portales, cap, comentario]) {
      for (const color of ["light", "dark"]) {
        for (const width of [360, 1280, 320, 768]) {
          await probar(b, url, width, color);
          if (motor === chromium && [360, 1280].includes(width))
            await auditar(b, url, width, color);
        }
      }
      console.log(motor.name(), url, "OK");
    }
  } finally {
    await b.close();
  }
}
