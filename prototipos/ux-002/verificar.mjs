import { chromium, firefox, expect } from "@playwright/test";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { textoVisible } from "../../src/contratos/texto.ts";
import { tokensGraficos } from "../../src/contratos/interlineal.ts";
import { transliterarPalabra } from "../../src/dominio/derivacion/transliteracion.ts";
import { analizarPalabra } from "../../src/dominio/derivacion/morfologia.ts";

process.chdir(import.meta.dirname);
const leer = (ruta) => JSON.parse(readFileSync("../../" + ruta + ".json"));
const { politicaOrtografica } = leer("data/ediciones/rv1909/meta");
const normal = (s) => s.replace(/\s+/gu, " ").trim();
const abrir = { a: ".desplegar > summary", b: "label[for=doble]", c: ".abrir" };
const tema = { light: "claro", dark: "oscuro" };
const archivos = [31, 25, 24, 26, 32];
const errores = [];
async function comprobar(p, estado) {
  await expect
    .poll(() => p.evaluate(() => document.fonts.status))
    .toBe("loaded");
  const fallos = await p.evaluate(() => {
    const fallos = [];
    for (const el of document.querySelectorAll(
      "html, [popover], .interlineal, .palabra",
    )) {
      if (!el.checkVisibility() || el.closest("details.desplegar:not([open])"))
        continue;
      if (el.scrollWidth > el.clientWidth + 1)
        fallos.push([el.tagName, el.id, el.scrollWidth, el.clientWidth]);
    }
    for (const el of document.querySelectorAll("a,label,button,summary")) {
      if (!el.checkVisibility()) continue;
      const { width, height } = el.getBoundingClientRect();
      if (width < 43.99 || height < 43.99)
        fallos.push([el.outerHTML.slice(0, 60), width, height]);
    }
    return fallos;
  });
  assert.deepEqual(fallos, [], estado + " " + JSON.stringify(fallos));
}
async function contenido(p, cap) {
  const textos = await p.locator(".verso").allTextContents();
  assert.equal(textos.length, archivos[cap - 1]);
  for (const [i, verso] of textos.entries()) {
    const v = leer("data/ediciones/rv1909/texto/Gen." + cap + "." + (i + 1));
    assert.equal(normal(verso), textoVisible(v, politicaOrtografica));
  }
  if (cap !== 1) return;
  const mostrar = (s) =>
    p.url().endsWith("/final-capitulo.html")
      ? s.replace(/[\u0591-\u05af]/gu, "")
      : s;
  const inter = await p.locator(".interlineal").evaluateAll((lista) =>
    lista.map((el) => ({
      original: el.querySelector(".original").textContent,
      palabras: Array.from(el.querySelectorAll(".palabra"), (w) =>
        ["[lang=he]", "[lang=he-Latn]", ".sentido", ".analisis"].map(
          (selector) => w.querySelector(selector).textContent,
        ),
      ),
    })),
  );
  assert.equal(inter.length, 5);
  for (const [i, datos] of inter.entries()) {
    const osis = "Gen.1." + (i + 1);
    const palabras = leer("data/original/oshb/normalizado/" + osis);
    const { glosas } = leer("content/glosas/" + osis);
    assert.equal(
      normal(datos.original),
      mostrar(tokensGraficos(palabras).join(" ")),
    );
    assert.deepEqual(
      datos.palabras.map((f) => f.map(normal)),
      palabras.map((w) => [
        mostrar(w.superficie),
        transliterarPalabra(w),
        glosas
          .filter((g) => g.idPalabra === w.idOrigen)
          .sort((a, b) => a.indice - b.indice)
          .map((g) => g.texto)
          .join(" "),
        "Análisis gramatical " + analizarPalabra(w),
      ]),
    );
  }
}
async function revisar(browser, d, width, colorScheme) {
  const alto = width === 360 ? 800 : 900;
  const motor = browser.browserType().name();
  const p = await browser.newPage({
    viewport: { width, height: alto },
    colorScheme,
    javaScriptEnabled: false,
    hasTouch: width < 768,
  });
  p.setDefaultTimeout(5000);
  const recursos = new Set();
  p.on("request", (req) => recursos.add(req.url()));
  p.on("requestfailed", (req) => errores.push(req.url()));
  const id = [d, width, tema[colorScheme]].join("-");
  const captura = async (estado) => {
    await comprobar(p, id + " " + estado);
    if (motor === "chromium" && [360, 1280].includes(width)) {
      await p.mouse.move(0, 0);
      await p.screenshot({ path: "capturas/" + id + "-" + estado + ".png" });
    }
  };
  await p.goto(new URL(d + ".html", import.meta.url).href);
  if (width === 360) await contenido(p, 1);
  assert.equal(await p.locator(".interlineal:visible").count(), 0);
  await captura("cerrado");
  for (let i = 1; i <= 5; i++) {
    if (i === 1 || d !== "b")
      await p
        .locator(abrir[d])
        .nth(i - 1)
        .click();
    const panel = p.locator("#v" + i + " .interlineal");
    await expect(panel).toBeVisible();
    if (i === 1) await captura("abierto");
    const palabra = panel.locator(".palabra > summary").first();
    await palabra.focus();
    await expect(palabra).toBeFocused();
    await p.keyboard.press("Enter");
    await expect(panel.locator(".analisis").first()).toBeVisible();
    await comprobar(p, id + " v" + i);
    if (d === "c") {
      await p.keyboard.press("Escape");
      await expect(panel).toBeHidden();
    }
  }
  await p.locator(".nota-texto > summary").click();
  await p.locator(".fuentes > summary").click();
  await comprobar(p, id + " comentario y fuentes");
  await p.locator(".edicion summary").click();
  await comprobar(p, id + " edición");
  const fondo = () =>
    p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const antes = await fondo();
  await p.locator(".tema").click();
  assert.notEqual(await fondo(), antes);
  await p.locator(".tema").click();
  assert.equal(await fondo(), antes);
  if (motor === "chromium" && width === 360 && colorScheme === "light") {
    console.log(
      d,
      [...recursos].map((url) => fileURLToPath(url).split("/").pop()).join(" "),
      [...recursos].reduce(
        (s, url) => s + statSync(fileURLToPath(url)).size,
        0,
      ),
      "bytes",
    );
  }
  for (const cap of [2, 3, 4, 5, 1]) {
    await p
      .locator("nav")
      .first()
      .getByLabel("Capítulo " + cap, { exact: true })
      .click();
    await p
      .locator("h1")
      .getByText("Génesis " + cap, { exact: true })
      .waitFor();
    if (width === 360) await contenido(p, cap);
    await comprobar(p, id + " cap " + cap);
  }
  assert.ok([...recursos].every((url) => url.startsWith("file:")));
  await p.close();
}
async function contraste(browser, d, colorScheme, width) {
  // Solo el instrumento de auditoría necesita JavaScript. No se incluye en las páginas.
  const p = await browser.newPage({
    colorScheme,
    viewport: { width, height: 900 },
  });
  await p.goto(new URL(d + ".html", import.meta.url).href);
  await p.addScriptTag({ path: "../../node_modules/axe-core/axe.min.js" });
  for (const abierto of [false, true]) {
    if (abierto) {
      await p.locator(".nota-texto > summary").click();
      await p.locator(".fuentes > summary").click();
      await p.locator(abrir[d]).first().click();
      await p.locator(".palabra summary").first().click();
    }
    await expect
      .poll(() => p.evaluate(() => document.fonts.status))
      .toBe("loaded");
    const problemas = await p.evaluate(async () => {
      const { violations } = await window.axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
        },
      });
      return violations.map((v) => [
        v.id,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]);
    });
    if (problemas.length)
      errores.push({ d, colorScheme, width, abierto, problemas });
  }
  await p.close();
}
for (const motor of [firefox, chromium]) {
  const browser = await motor.launch();
  console.log(motor.name(), browser.version());
  try {
    for (const d of "abc") {
      for (const color of Object.keys(tema)) {
        for (const w of [320, 360, 768, 1280])
          await revisar(browser, d, w, color);
        if (motor === chromium)
          await Promise.all(
            [360, 1280].map((w) => contraste(browser, d, color, w)),
          );
        console.log(d, color, "geometría y texto OK");
        if (errores.length) console.log(JSON.stringify(errores.slice(-1)));
      }
    }
  } finally {
    await browser.close();
  }
}
assert.deepEqual(errores, []);
