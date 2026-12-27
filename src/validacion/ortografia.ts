const diacriticos = new Set([
  "dé",
  "él",
  "más",
  "mí",
  "sé",
  "sí",
  "té",
  "tú",
  "adónde",
  "cómo",
  "cuál",
  "cuáles",
  "cuán",
  "cuándo",
  "cuánto",
  "cuánta",
  "cuántos",
  "cuántas",
  "dónde",
  "qué",
  "quién",
  "quiénes",
  "idónea",
]);
const abierta = /[aeoáéó]/u;
const aguda = /[áéíóú]/u;

function tildeAntigua(palabra: string) {
  if (!aguda.test(palabra) || diacriticos.has(palabra)) return false;
  if (/^[áéóú]$/u.test(palabra)) return true;

  // Se omite la u muda antes de identificar los núcleos vocálicos.
  const sonidos = palabra.replace(/([gq])u(?=[eiéí])/gu, "$1");
  if (/[aeo]h?[íú]|[íú]h?[aeo]/u.test(sonidos)) return false; // Tilde de hiato.
  const grupos = sonidos.match(/[aeiouáéíóúü]+/gu) ?? [];
  const silabas: string[] = [];
  for (const vocales of grupos) {
    let nucleo = vocales[0];
    for (let i = 1; i < vocales.length; i++) {
      const anterior = vocales[i - 1];
      const actual = vocales[i];
      if (abierta.test(anterior) && abierta.test(actual)) {
        silabas.push(nucleo);
        nucleo = actual;
      } else nucleo += actual;
    }
    silabas.push(nucleo);
  }
  return (
    silabas.length === 1 ||
    (aguda.test(silabas.at(-2) ?? "") &&
      /(?:[aeiouáéíóúü]|[aeiouáéíóúü][ns])$/u.test(palabra))
  );
}

export function grafiasAntiguas(texto: string) {
  return [
    ...new Set(
      (texto.match(/[\p{L}\p{M}]+/gu) ?? []).filter((original) => {
        const palabra = original.normalize("NFC");
        return (
          /^\p{Lu}{2,}$/u.test(palabra) || tildeAntigua(palabra.toLowerCase())
        );
      }),
    ),
  ];
}
