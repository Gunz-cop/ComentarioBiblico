export type Fragmento = {
  tipo: "texto" | "cursiva" | "he" | "tr" | "ref";
  texto: string;
};

const especial = /[<>*\[\]`]|(?:__|~~|!\[)/u;
const marcas = /\[\[(he|tr|ref):([^\[\]<>*\n]+)\]\]|\*([^*\[\]<>\n]+)\*/gu;

export function analizarEnLinea(texto: string): Fragmento[] {
  const fragmentos: Fragmento[] = [];
  let posicion = 0;
  function agregarTexto(valor: string) {
    if (especial.test(valor))
      throw new Error(
        "Usa texto plano, *cursiva*, [[he:…]], [[tr:…]] o [[ref:…]].",
      );
    if (valor) fragmentos.push({ tipo: "texto", texto: valor });
  }

  for (const coincidencia of texto.matchAll(marcas)) {
    const [marca, tipo, valor, cursiva] = coincidencia;
    const inicio = coincidencia.index;
    agregarTexto(texto.slice(posicion, inicio));
    const contenido = valor ?? cursiva;
    if (
      !contenido.trim() ||
      especial.test(contenido) ||
      (tipo === "ref" && /\s/u.test(contenido))
    ) {
      throw new Error(
        "Completa el contenido del marcador sin marcado anidado.",
      );
    }
    fragmentos.push({
      tipo: (tipo ?? "cursiva") as Fragmento["tipo"],
      texto: contenido,
    });
    posicion = inicio + marca.length;
  }
  agregarTexto(texto.slice(posicion));
  return fragmentos;
}
