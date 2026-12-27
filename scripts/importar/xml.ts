// Subconjunto XML de los dos originales fijados. No admite DTD.
export type Gramatica = Readonly<Record<string, readonly string[]>>;
type Evento =
  | { tipo: "abre"; nombre: string; atributos: Record<string, string> }
  | { tipo: "cierra"; nombre: string }
  | { tipo: "texto"; texto: string };

function expandirEntidades(texto: string) {
  const entidades: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
  };
  return texto.replace(/&(?:([^&;\s]+);)?/gu, (original, nombre?: string) => {
    if (nombre && Object.hasOwn(entidades, nombre)) return entidades[nombre];
    if (nombre && /^#(?:\d+|x[\da-f]+)$/iu.test(nombre)) {
      const valor = nombre.startsWith("#x")
        ? Number.parseInt(nombre.slice(2), 16)
        : Number(nombre.slice(1));
      return String.fromCodePoint(valor);
    }
    throw new Error(`Entidad XML no prevista: ${original}.`);
  });
}

export function* eventosXml(
  xml: string,
  raiz: string,
  gramatica: Gramatica,
): Generator<Evento> {
  const tokens =
    /<!--[^]*?-->|<\?xml\s+[^?]*\?>|<\/?[\w:.-]+(?:[^<>"']|"[^"]*"|'[^']*')*>|[^<]+/guy;
  const etiqueta = /^<(\/?)([\w:.-]+)([^]*?)(\/?)>$/u;
  const atributo = /\s+([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/guy;
  const pila: string[] = [];
  let raizEncontrada = false;
  let posicion = 0;
  while (posicion < xml.length) {
    tokens.lastIndex = posicion;
    const token = tokens.exec(xml)?.[0];
    if (!token) throw new Error(`XML no admitido en la posición ${posicion}.`);
    posicion = tokens.lastIndex;
    if (token.startsWith("<!--") || token.startsWith("<?xml ")) continue;
    if (!token.startsWith("<")) {
      if (pila.length) yield { tipo: "texto", texto: expandirEntidades(token) };
      else if (token.trim()) throw new Error("Texto fuera de la raíz XML.");
      continue;
    }
    const [, cierre, nombre, resto, vacio] = etiqueta.exec(token)!;
    const padre = pila.at(-1);
    if (cierre) {
      if (padre !== nombre || resto.trim() || vacio)
        throw new Error(`Cierre XML inesperado: ${token}.`);
      pila.pop();
      yield { tipo: "cierra", nombre };
      continue;
    }
    if (
      padre
        ? !gramatica[padre]?.includes(nombre)
        : raizEncontrada || nombre !== raiz
    ) {
      throw new Error(
        `Elemento XML no previsto: <${nombre}> dentro de ${padre ?? "el documento"}.`,
      );
    }
    raizEncontrada = true;
    const atributos: Record<string, string> = Object.create(null) as Record<
      string,
      string
    >;
    atributo.lastIndex = 0;
    while (resto.slice(atributo.lastIndex).trim()) {
      const par = atributo.exec(resto);
      if (!par || Object.hasOwn(atributos, par[1]))
        throw new Error(`Atributo XML inválido: ${token}.`);
      atributos[par[1]] = expandirEntidades(par[2] ?? par[3]);
    }
    yield { tipo: "abre", nombre, atributos };
    if (vacio) yield { tipo: "cierra", nombre };
    else pila.push(nombre);
  }
  if (!raizEncontrada || pila.length)
    throw new Error("Documento XML incompleto.");
}
