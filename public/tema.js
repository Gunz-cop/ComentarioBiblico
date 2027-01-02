try {
  const raiz = document.documentElement;
  const sistema = matchMedia("(prefers-color-scheme: dark)");
  const aplicar = () =>
    (raiz.dataset.tema =
      localStorage.tema || (sistema.matches ? "dark" : "light"));
  aplicar();
  sistema.onchange = aplicar;
  document.addEventListener("click", (e) => {
    if (e.target.closest(".tema")) {
      localStorage.tema = raiz.dataset.tema === "light" ? "dark" : "light";
      aplicar();
    }
  });
} catch {}
