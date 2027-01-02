// Módulos de texto incluidos en el Worker, servidos solo tras validar Access.
export const js = `
const buscar = document.querySelector("input[type=search]");
if (buscar)
  buscar.oninput = () => {
    let n = 0;
    for (const item of document.querySelectorAll("[data-item]")) {
      item.hidden = !item.textContent
        .toLowerCase()
        .includes(buscar.value.trim().toLowerCase());
      if (!item.hidden) n++;
    }
    document.querySelector("output").textContent = n + " resultados";
  };

const abrir = document.querySelector("#ampliar");
if (abrir) {
  const serie = document.querySelector("#serie"),
    dialogo = document.querySelector("dialog");
  abrir.hidden = false;
  abrir.onclick = () => {
    dialogo.append(serie);
    dialogo.showModal();
  };
  dialogo.querySelector("button").onclick = () => dialogo.close();
  dialogo.onclose = () => {
    dialogo.after(serie);
    abrir.focus();
  };
}

const controles = document.querySelectorAll("[data-tipo]");
async function estado(boton) {
  const aviso = document.querySelector("output"),
    total = document.querySelector("#excluidas");
  for (const b of controles) b.disabled = true;
  aviso.textContent = "";
  try {
    if (boton) {
      const cambio = await fetch("/exclusiones?tipo=" + boton.dataset.tipo, {
        method:
          boton.getAttribute("aria-pressed") === "true" ? "DELETE" : "POST",
        // Con no-referrer, el modo same-origin produce Origin: null en WebKit.
        // El modo predeterminado conserva Origin. CSP limita el destino al panel.
        redirect: "error",
      });
      if (!cambio.ok) throw Error();
    }
    const r = await fetch("/exclusiones", {
      mode: "same-origin",
      redirect: "error",
    });
    if (!r.ok) throw Error();
    const datos = await r.json();
    total.textContent = datos.total ?? "No disponible";
    total.classList.toggle("cifra", datos.total != null);
    for (const b of controles) {
      const activo = datos[b.dataset.tipo];
      if (activo == null) {
        b.textContent = "No disponible";
        b.removeAttribute("aria-pressed");
        continue;
      }
      b.disabled = false;
      b.setAttribute("aria-pressed", String(activo));
      b.textContent = activo ? "Sí" : "No";
      b.onclick = () => estado(b);
    }
  } catch {
    total.textContent = "No disponible";
    total.classList.remove("cifra");
    aviso.textContent = "No disponible";
    for (const b of controles) {
      b.removeAttribute("aria-pressed");
      b.textContent = "No disponible";
    }
  }
}
if (controles.length) estado();
`;

export const css = `
* {
  box-sizing: border-box;
}
[hidden] {
  display: none !important;
}
:root {
  color-scheme: light dark;
  --tinta: light-dark(#1d2434, #f7f7fa);
  --suave: light-dark(#536075, #b9c5d1);
  --linea: color-mix(in srgb, var(--tinta) 17%, transparent);
  --papel: light-dark(#fff, #131b29);
  --acento: light-dark(#234b86, #a8ccff);
  --plano: light-dark(#edf3fc, #213555);
}
body {
  margin: auto;
  width: min(92%, 1000px);
  background: var(--papel);
  color: var(--tinta);
  font:
    1rem/1.45 system-ui,
    sans-serif;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
  padding-bottom: 5rem;
}
header {
  border-bottom: 1px solid var(--linea);
  padding-top: 1rem;
}
.marca,
nav,
.rangos,
.fila,
form {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
}
.marca {
  justify-content: start;
  font-weight: 750;
  color: var(--acento);
  letter-spacing: -0.02em;
}
.marca svg {
  width: 26px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}
nav {
  font-size: 0.86rem;
  margin-top: 0.5rem;
}
a,
button,
summary {
  color: var(--acento);
  font-weight: 650;
  text-decoration: none;
  cursor: pointer;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
}
a:hover,
summary:hover {
  text-decoration: underline;
}
[aria-current] {
  border-bottom: 3px solid;
  padding-top: 3px;
}
:focus-visible {
  outline: 3px solid var(--acento);
  outline-offset: 2px;
}
main > .fila {
  margin: 1.4rem 0;
}
h1,
h2 {
  margin: 0;
  letter-spacing: -0.03em;
}
h1 {
  font-size: clamp(1.55rem, 4vw, 2.2rem);
}
h2 {
  font-size: 1.05rem;
}
section {
  border: 1px solid var(--linea);
  border-radius: 18px;
  padding: 1rem;
  min-width: 0;
  margin: 1rem 0;
}
section h2 {
  margin-bottom: 0.5rem;
}
strong {
  display: block;
  color: var(--acento);
  font-size: 1.3rem;
  line-height: 1.25;
  margin: 0.5rem 0;
}
.cifra {
  font-size: 2.65rem;
  letter-spacing: -0.045em;
}
small,
details,
output {
  display: block;
  color: var(--suave);
  font-size: 0.86rem;
}
summary:after {
  margin-left: 0.4em;
  content: " ＋";
}
details[open] summary:after {
  margin-left: 0.4em;
  content: " −";
}
.tarjetas,
.dos {
  display: grid;
  gap: 0.7rem;
  margin: 1rem 0;
}
.tarjetas {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
:is(.tarjetas, .dos) section {
  margin: 0;
}
.tarjetas section {
  padding: 0.85rem;
  display: flex;
  flex-direction: column;
}
.tarjetas:not(.pareja) section:first-child,
.dos section:has(strong) {
  background: var(--plano);
  border-color: transparent;
}
.mini {
  width: 100%;
  height: 42px;
  fill: var(--acento);
  margin-top: auto;
  padding-top: 12px;
}
.mini rect:not(:last-child) {
  opacity: 0.5;
}
section .fila {
  width: 100%;
  padding: 0.55rem 0;
  min-height: 44px;
  gap: 0.75rem;
}
.fila h2 {
  margin: 0;
}
.fila b {
  color: var(--acento);
}
.articulo,
.fila + .fila {
  border-top: 1px solid var(--linea);
}
.articulo b {
  white-space: nowrap;
}
.articulo small {
  font-weight: 400;
}
button,
input {
  font: inherit;
  padding: 0.55rem 0.75rem;
  border: 1px solid var(--suave);
  background: var(--papel);
  border-radius: 10px;
  min-height: 44px;
  color: inherit;
  max-width: 100%;
}
button {
  background: var(--plano);
  border: 0;
  color: var(--acento);
  font-weight: 650;
  justify-content: center;
  min-width: 58px;
  font-size: 0.88rem;
}
[aria-pressed="true"] {
  color: var(--papel);
  background: var(--acento);
}
form {
  flex-wrap: wrap;
}
.rangos {
  width: 100%;
  margin-top: 0.45rem;
}
.rangos button {
  flex: 1;
  padding: 0.4rem 0.15rem;
}
input[type="search"] {
  width: 100%;
  margin: 0.5rem 0;
}
progress {
  display: block;
  width: 100%;
  height: 0.4rem;
  accent-color: var(--acento);
}
.visor {
  overflow-x: auto;
  direction: rtl;
}
.visor svg {
  direction: ltr;
  display: block;
  min-width: 100%;
  text-anchor: middle;
  font-size: 12px;
  fill: var(--suave);
}
.valor {
  font-weight: bold;
  fill: var(--tinta);
  stroke: var(--papel);
  stroke-width: 4;
  paint-order: stroke;
}
.media {
  stroke: var(--tinta);
  stroke-width: 2;
  fill: var(--papel);
  filter: drop-shadow(0 0 2px var(--papel));
}
dialog {
  width: 98vw;
  max-width: none;
  max-height: none;
  background: var(--papel);
  color: inherit;
  border: 0;
  border-radius: 16px;
  padding: 0.75rem;
}
dialog::backdrop {
  background: var(--tinta);
  opacity: 0.5;
}
@media (orientation: portrait) {
  dialog {
    width: 96dvh;
    position: fixed;
    inset: 50% auto auto 50%;
    margin: 0;
    transform: translate(-50%, -50%) rotate(90deg);
  }
}
table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 0.81rem;
  text-align: right;
}
th:first-child {
  text-align: left;
  width: 30%;
}
th,
td {
  padding: 0.55rem 0.1rem;
  border-bottom: 1px solid var(--linea);
}
@media (min-width: 700px) {
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 0;
  }
  nav {
    gap: 1.6rem;
    font-size: 1rem;
    margin: 0;
  }
  .tarjetas:not(.pareja) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .dos {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  section,
  .tarjetas section {
    padding: 1.4rem;
  }
  .rangos {
    width: 45%;
    margin: 0 0 0 auto;
  }
  table {
    font-size: 0.95rem;
  }
}
`;
