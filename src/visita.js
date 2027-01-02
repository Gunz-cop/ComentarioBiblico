(() => {
  const ruta = location.pathname;
  let anterior = "";
  if (document.referrer) {
    const url = new URL(document.referrer);
    anterior = url.origin === location.origin ? url.pathname : url.hostname;
  }
  const avisar = (evento) =>
    fetch("/api/visita", {
      method: "POST",
      keepalive: true,
      referrerPolicy: "origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evento, ruta, anterior }),
    }).catch(() => {});
  avisar("vista");
  const final = document.querySelector("[data-final-comentario]");
  if (!final || !window.IntersectionObserver) return;
  const observador = new IntersectionObserver((entradas) => {
    if (entradas.some((e) => e.isIntersecting)) {
      observador.disconnect();
      avisar("fin");
    }
  });
  observador.observe(final);
})();
