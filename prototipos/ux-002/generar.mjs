import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
import { textoVisible } from "../../src/contratos/texto.ts";
import { tokensGraficos } from "../../src/contratos/interlineal.ts";
import { transliterarPalabra } from "../../src/dominio/derivacion/transliteracion.ts";
import { analizarPalabra } from "../../src/dominio/derivacion/morfologia.ts";
import { anclaSegmento } from "../../src/contratos/glosas.ts";

process.chdir(import.meta.dirname);
const archivo = (ruta) => readFileSync(ruta, "utf8");
const datos = (ruta) => JSON.parse(archivo("../../" + ruta + ".json"));
const edicion = datos("data/ediciones/rv1909/meta");
const oshb = datos("data/original/oshb/meta");
const comentario = archivo("comentario.html");
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const dibujos = {
  libro: "M12 6Q8 2 2 4v15q6-2 10 1 4-3 10-1V4q-6-2-10 2v14",
  luna: "M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z",
  sol: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
  nota: "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4H3ZM8 8h8m-8 5h5",
  abajo: "m6 9 6 6 6-6",
  salir: "M6 18 18 6M7 6h11v11",
  cerrar: "M5 5l14 14M5 19 19 5",
  arriba: "M12 20V4m-7 7 7-7 7 7",
  capas: "m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5",
};
const icono = (nombre) =>
  `<svg class="${nombre}" aria-hidden="true" viewBox="0 0 24 24"><path d="${dibujos[nombre]}"/></svg>`;
const etiqueta = "<small>Borrador</small>";
const nota = `<details class="nota-texto"><summary>${icono("nota")} Comentario ${etiqueta}</summary><div>${comentario}</div></details>`;
const hebreo = (s) => `<span dir="rtl" lang="he">${s}</span>`;

function interlineal(osis) {
  const palabras = datos("data/original/oshb/normalizado/" + osis);
  const { glosas, estado } = datos("content/glosas/" + osis);
  if (estado !== "borrador") throw Error("Revisar estado de " + osis);
  const porSegmento = new Map(glosas.map((g) => [anclaSegmento(g), g]));
  const filas = palabras
    .map((p) => {
      const glosa = p.segmentos
        .map((s) => {
          const g = porSegmento.get(anclaSegmento(s.procedencia));
          return g.tipo === "funcion"
            ? `<em>${esc(g.texto)}</em>`
            : esc(g.texto);
        })
        .join(" ");
      return `<li dir="ltr"><details id="${p.id}" class="palabra">
    <summary>
     ${hebreo(p.superficie)}
     <span class="sentido">${glosa}</span>
     <span lang="he-Latn" dir="ltr">${transliterarPalabra(p)}</span>
     <span class="mas" aria-hidden="true"></span>
     <span class="sr">Análisis gramatical</span>
    </summary>
    <div class="analisis"><strong>Análisis gramatical</strong> ${esc(analizarPalabra(p))}</div>
   </details></li>`;
    })
    .join("");
  return `<div class="interlineal">
 <p class="original" dir="rtl" lang="he">${tokensGraficos(palabras).join(" ")}</p>
 <div class="rotulo">Glosas ${etiqueta}</div>
 <ol dir="rtl" aria-label="Palabras de Génesis ${osis.slice(4).replace(".", ":")}">${filas}</ol>
 </div>`;
}
function estudio(d, n, osis, texto) {
  const contenido = interlineal(osis);
  const ref = "1:" + n;
  if (d === "a")
    return `<details class="desplegar"><summary><span lang="he" dir="rtl" aria-hidden="true">א</span> Hebreo <span class="sr">de ${ref}</span>${icono("abajo")}</summary>${contenido}</details>`;
  if (d === "b") return contenido;
  return `<button popovertarget="f${n}" class="abrir">Hebreo <span class="sr">de ${ref}</span>${icono("salir")}</button>
 <section popover id="f${n}" aria-labelledby="titulo${n}">
 <div class="barra"><h2 id="titulo${n}">Hebreo · Génesis ${ref}</h2>
 <button autofocus popovertarget="f${n}" popovertargetaction="hide" aria-label="Cerrar hebreo">${icono("cerrar")}</button></div>
 ${d === "final" ? `<p class="espanol">${texto}</p>` : ""}${contenido}</section>`;
}
function versiculo(d, cap, n) {
  const osis = "Gen." + cap + "." + n;
  const original = datos("data/ediciones/rv1909/texto/" + osis);
  const texto = esc(textoVisible(original, edicion.politicaOrtografica));
  const numero = `<a class="numero" href="#v${n}" aria-label="Versículo ${n}">${n}</a>`;
  const extra = cap === 1 && n <= 5 ? estudio(d, n, osis, texto) : "";
  const comentario =
    cap === 1 && n === 1
      ? d === "final"
        ? `<a class="comentar" href="final-comentario.html">${icono("nota")} Comentario ${icono("salir")}</a>`
        : nota
      : "";
  return `<article id="v${n}" data-osis="${osis}" aria-label="Génesis ${cap}:${n}">
 ${numero}<p class="verso">${texto}</p>
 ${extra || comentario ? `<div class="acciones">${extra}${comentario}</div>` : ""}
 </article>`;
}
const destino = (d, c) =>
  d === "final"
    ? c === 1
      ? "final-capitulo.html"
      : destino("a", c)
    : d + (c === 1 ? "" : "-" + c) + ".html";
const capitulos = [31, 25, 24, 26, 32];
const selector = `<div class="selector" role="radiogroup" aria-label="Vista de los versículos 1 a 5">
<input class="sr" type="radio" id="lectura" name="vista" checked><label for="lectura">${icono("libro")} Lectura</label>
<input class="sr" type="radio" id="doble" name="vista"><label for="doble">${icono("capas")} Hebreo <span>1–5</span></label></div>`;
function pagina(d, cap, total, articulo = "") {
  const sierra = d === "a" || d === "final";
  const nav = `<nav aria-label="Capítulos de Génesis">${capitulos.map((_, i) => `<a href="${destino(d, i + 1)}" aria-label="Capítulo ${i + 1}" ${i + 1 === cap ? 'aria-current="page"' : ""}>${i + 1}</a>`).join("")}</nav>`;
  const marca = `<div class="marca">${icono(d === "b" ? "capas" : "libro")}Versículo Interlineal</div>`;
  const tema = `<label class="tema"><input type="checkbox" class="sr" aria-label="Invertir tema del sistema">${icono("luna")}${icono("sol")}</label>`;
  const portada = `<div class="portada">
 <div class="titulo"><h1>Génesis ${cap}</h1><details class="edicion"><summary><span>${edicion.nombre}</span>${icono("abajo")}</summary><p>${total} versículos.${cap === 1 ? " Génesis 1:1 · La edición de 1909 dice «crió»." : ""}</p></details></div>
 ${sierra ? "" : nav}</div>`;
  return `<!doctype html>
 <html lang="es">
 <head>
 <meta charset="utf-8"><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width, initial-scale=1">
 <meta name="robots" content="noindex,nofollow"><title>Génesis ${cap}${articulo ? ":1 · Comentario" : ""} · Versículo Interlineal</title>
 <link rel="stylesheet" href="base.css"><link rel="stylesheet" href="${sierra ? "a" : d}.css">${d === "final" ? '<link rel="stylesheet" href="final.css">' : ""}
 </head>
 <body id="inicio"${articulo ? ' class="revista"' : ""}>
 <header>${marca}${sierra ? nav : ""}${tema}</header>
 <main>
 ${
   articulo ||
   `${portada}
 <div class="lectura">${d === "final" ? '<p class="resumen"><small>Texto de muestra</small> Génesis 1 narra la creación de los cielos y la tierra en seis días.</p>' : ""}
 ${d === "b" && cap === 1 ? selector : ""}
 ${Array.from({ length: total }, (_, i) => versiculo(d, cap, i + 1)).join("")}`
 }
 <footer>
 ${
   articulo
     ? `<a href="final-capitulo.html#v1">← Volver al capítulo</a><a href="final-capitulo.html#v2">Génesis 1:2 →</a>`
     : `<a class="volver" href="#inicio">${icono("arriba")} Génesis ${cap}</a>
 ${nav.replace("Capítulos de Génesis", "Ir a otro capítulo")}`
 }
 <details class="fuentes"><summary>Fuentes y licencias ${icono("abajo")}</summary>
 <p>${edicion.procedencia.atribucion} Ortografía actualizada según la edición del proyecto.</p>
 ${
   cap === 1
     ? `<p>${oshb.atribucion}. ${oshb.licencia} ${oshb.cambios}</p>
 <p>Transliteración y análisis derivados de OSHB. Glosas y comentario en borrador, sin aprobación editorial.</p>`
     : ""
 }
 <p>Fuentes locales bajo SIL Open Font License 1.1. Licencias en la carpeta fonts.</p>
 </details></footer>
 ${articulo ? "" : "</div>"}</main></body></html>`;
}
for (const d of ["a", "b", "c"]) {
  for (const [i, total] of capitulos.entries()) {
    writeFileSync(
      destino(d, i + 1),
      await format(pagina(d, i + 1, total), { parser: "html" }),
    );
  }
}

// Las llamadas conservan el orden de los tres apuntes y sus fuentes en UX-001.
function articuloFinal() {
  const fuentes = [];
  function conFuente(fragmento) {
    const match = fragmento.match(
      /<span class="afirmacion"\s*>\[([^]*?)\]<\/span\s*>/,
    );
    if (!match) throw Error("Falta la fuente del borrador");
    const n = fuentes.push(match[1]);
    return fragmento.replace(
      match[0],
      `<a class="llamada" id="nota${n}" href="#fuente${n}" aria-label="Fuente ${n}">${n}</a>`,
    );
  }
  const explicacion = conFuente(comentario.match(/<p>([^]*?)<\/p>/)[1]);
  const notas = [...comentario.matchAll(/<li>([^]*?)<\/li>/g)]
    .map((m) => `<p>${conFuente(m[1])}</p>`)
    .join("");
  if (fuentes.length !== 3) throw Error("Revisar llamadas del comentario");
  const texto = esc(
    textoVisible(
      datos("data/ediciones/rv1909/texto/Gen.1.1"),
      edicion.politicaOrtografica,
    ),
  );
  const muestra = archivo("muestra.txt")
    .trim()
    .split("\n---\n")
    .map(
      (bloque) =>
        `<div class="muestra"><small>Texto de muestra</small>${bloque
          .split("\n\n")
          .map((p) => `<p>${esc(p)}</p>`)
          .join("")}</div>`,
    );
  const secciones = [
    ["explicacion", "Explicación", `<p>${explicacion}</p>${muestra[0]}`],
    ["notas", "Notas lingüísticas", notas + muestra[1]],
    ["lecturas", "Otras lecturas", muestra[2]],
    [
      "referencias",
      "Referencias cruzadas",
      '<a href="a-2.html#v1">Génesis 2:1 →</a>',
    ],
    [
      "fuentes",
      "Fuentes",
      `<ol>${fuentes.map((f, i) => `<li id="fuente${i + 1}"><a href="#nota${i + 1}" aria-label="Volver a la llamada ${i + 1}">${i + 1} ↑</a><span>${f}</span></li>`).join("")}</ol>`,
    ],
    [
      "ficha",
      "Ficha editorial",
      `<dl><dt>Estado</dt><dd>Borrador</dd><dt>Fecha de revisión</dt><dd>Pendiente</dd><dt>Uso de IA</dt><dd>Redacción asistida por IA. Sin revisión humana registrada.</dd><dt>Procedencia</dt><dd>Anexo A de los requisitos y borrador de UX-001. Hebreo de OSHB, transliteración y análisis derivados, glosas editoriales en borrador.</dd></dl>`,
    ],
  ];
  return `<nav class="migas" aria-label="Migas de pan"><span>Génesis</span> › <a href="final-capitulo.html">Capítulo 1</a> › <span aria-current="page">Versículo 1</span></nav>
 <article class="pieza" data-osis="Gen.1.1">
 <div class="apertura">
 <div class="rubrica">Comentario · Génesis 1:1 ${etiqueta}</div>
 <h1>«En el principio»</h1>
 <p class="entrada">¿Quién realiza la acción y qué abarca la expresión «los cielos y la tierra»?</p>
 </div>
 <figure><blockquote>${texto}</blockquote><figcaption><span>${edicion.nombre}</span>${estudio("final", 1, "Gen.1.1", texto)}</figcaption></figure>
 <div class="columnas">
 <nav class="indice" aria-label="Índice del artículo"><strong>En este artículo</strong>${secciones.map(([id, t]) => `<a href="#${id}">${t}</a>`).join("")}</nav>
 <div class="prosa">${secciones.map(([id, t, contenido]) => `<section id="${id}"><h2>${t}</h2>${contenido}</section>`).join("")}</div>
 </div></article>`;
}
for (const [nombre, articulo] of [
  ["capitulo", ""],
  ["comentario", articuloFinal()],
]) {
  writeFileSync(
    "final-" + nombre + ".html",
    await format(pagina("final", 1, 31, articulo), { parser: "html" }),
  );
}
