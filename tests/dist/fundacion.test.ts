import { prepararLanzamiento } from "../fixtures/lanzamiento.ts";
import { rutaFicha } from "../../src/dominio/silo.ts";
import { rutasBiblicas } from "../../src/dominio/rutas.ts";
import { esSustancial } from "../../src/dominio/publicacion.ts";
import type { entrada } from "../../src/seo/lectura.ts";
import { copiarSitio } from "../fixtures/copiar-sitio.ts";
import { esquemaComentario } from "../../src/contratos/comentario.ts";
import { gzipSync } from "node:zlib";
import { fuente, revisada } from "../fixtures/f1a/datos.ts";
import { institucionales, esquemaFicha } from "../../src/contratos/ficha.ts";
import { esquemaGlosas } from "../../src/contratos/glosas.ts";
import { esquemaJsonLd } from "../../src/contratos/jsonld.ts";
import { esquemaPortada } from "../../src/contratos/portada.ts";
import {
  decodificar,
  textoPlano,
  leerJsonLd,
  leerMapa,
  leerPaginas,
} from "../fixtures/leer-dist.ts";
import {
  cargarRepositorio,
  leerArchivo,
} from "../../src/validacion/archivos.ts";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdir,
  writeFile,
  readdir,
  mkdtemp,
  readFile,
  rm,
} from "node:fs/promises";
import { resolve, join } from "node:path";
import { test } from "node:test";
import { calcularHuellaDist } from "../../scripts/verificar/huella-dist.ts";
import { URL_CANONICA } from "../../src/dominio/identidad.ts";
import { URL_DE_PRUEBA } from "../../scripts/verificar/modo.ts";

const modoBuild = process.env.SITIO_MODO === "test" ? "test" : "produccion";
const sitioUrl = modoBuild === "test" ? URL_DE_PRUEBA : URL_CANONICA;

async function leerManifiesto(directorio: string) {
  const json = await readFile(join(directorio, "build.json"), "utf8");
  return JSON.parse(json);
}

async function construir(
  modo: "produccion" | "test" | "preview",
  verificar: (directorio: string) => Promise<void>,
  cwd = ".",
) {
  const directorio = await mkdtemp(".dist-verificacion-");

  try {
    const npm = process.env.npm_execpath;
    assert.ok(npm, "Ejecuta esta prueba con npm run test:dist.");
    execFileSync(
      process.execPath,
      [npm, "run", "build", "--", "--outDir", resolve(directorio)],
      {
        cwd,
        env: {
          ...process.env,
          SITIO_MODO: modo,
          SITIO_URL: modo === "produccion" ? URL_CANONICA : URL_DE_PRUEBA,
        },
        stdio: "inherit",
      },
    );
    assert.equal(
      (await readdir(directorio)).includes("visita.js"),
      modo === "produccion",
    );
    for (const { html } of await leerPaginas(directorio)) {
      assert.equal(html.includes('src="/visita.js"'), modo === "produccion");
      assert.doesNotMatch(
        html,
        /<script(?![^>]*(?:src=|application\/ld\+json))[^>]*>/i,
      );
    }
    await verificar(directorio);
  } finally {
    await rm(directorio, { recursive: true, force: true });
  }
}

test("el artefacto tiene portada indexable, sitemap y manifiesto válido", async () => {
  const html = await readFile("dist/index.html", "utf8");
  assert.doesNotMatch(html, /\bnoindex\b/i);

  const sitemap = await readFile("dist/sitemap-0.xml", "utf8");
  const portada = new URL("/", sitioUrl).href;
  assert.ok(html.includes(`rel="canonical" href="${portada}"`));
  assert.ok(sitemap.includes(`<loc>${portada}</loc>`));

  const manifiesto = await leerManifiesto("dist");
  const commit = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  assert.deepEqual(manifiesto, {
    commit,
    modo: modoBuild,
    versionEsquema: 1,
    huellaDist: await calcularHuellaDist("dist"),
  });
});

test("dos builds del mismo modo dan la misma huellaDist", async () => {
  const primero = await leerManifiesto("dist");
  await construir(modoBuild, async (directorio) => {
    const segundo = await leerManifiesto(directorio);
    assert.equal(segundo.huellaDist, primero.huellaDist);
    console.log(`huellaDist reproducida: ${primero.huellaDist}`);
  });
});

test("preview marca la portada como no indexable y omite el sitemap", async () => {
  await construir("preview", async (directorio) => {
    const html = await readFile(join(directorio, "index.html"), "utf8");
    assert.match(html, /<meta name="robots" content="noindex"\s*\/?>/);
    assert.match(html, /No publicado/);
    const inicio = esquemaPortada.parse(
      leerArchivo("content/portadas/inicio.json"),
    );
    assert.ok(textoPlano(html).includes(inicio.afirmaciones[0].texto));
    assert.match(html, /href="https:\/\/example\.invalid\/"/);

    assert.ok(
      !(await readdir(directorio, { recursive: true })).some((a) =>
        a.endsWith(".md"),
      ),
    );
    for (const { html } of await leerPaginas(directorio))
      assert.doesNotMatch(html, /text\/markdown/);
    for (const archivo of [
      "agentes/v1/indice.json",
      "sitemap-0.xml",
      "sitemap-index.xml",
      "llms.txt",
    ]) {
      await assert.rejects(readFile(join(directorio, archivo)), {
        code: "ENOENT",
      });
    }
    assert.equal(
      await readFile(join(directorio, "robots.txt"), "utf8"),
      "User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n",
    );
  });
});

async function comprobarProduccion(
  dir: string,
  rutas: string[],
  articulos: Map<string, string>,
) {
  const archivos = await readdir(dir, { recursive: true });
  assert.deepEqual(
    archivos.filter((a) => a.endsWith(".html")).sort(),
    ["404.html", ...rutas.map((r) => r.slice(1) + "index.html")].sort(),
  );
  const error = await readFile(join(dir, "404.html"), "utf8");
  assert.doesNotMatch(error, /ld\+json|og:|rel="canonical"/);
  assert.deepEqual(
    archivos.filter((a) => a.endsWith(".md")).sort(),
    [...articulos.values()]
      .map((r) => rutasBiblicas.markdown(r).slice(1))
      .sort(),
  );
  assert.deepEqual(
    archivos.filter((a) => a.endsWith("indice.json")),
    articulos.size ? ["agentes/v1/indice.json"] : [],
  );
  if (articulos.size) {
    const indice = JSON.parse(
      await readFile(join(dir, "agentes/v1/indice.json"), "utf8"),
    ) as ReturnType<typeof entrada>[];
    assert.deepEqual(
      indice.map((e) => e.osis).sort(),
      [...articulos.keys()].sort(),
    );
    for (const e of indice) {
      const ruta = articulos.get(e.osis)!;
      assert.equal(e.html, URL_CANONICA + ruta);
      assert.equal(e.markdown, URL_CANONICA + rutasBiblicas.markdown(ruta));
    }
  }
  assert.equal(archivos.includes("llms.txt"), rutas.includes("/"));
  if (rutas.length) {
    assert.deepEqual(
      await leerMapa(dir),
      rutas.map((r) => URL_CANONICA + r).sort(),
    );
    assert.deepEqual(archivos.filter((a) => a.startsWith("sitemap")).sort(), [
      "sitemap-0.xml",
      "sitemap-index.xml",
    ]);
  } else {
    assert.deepEqual(
      archivos.filter((a) => /^(sitemap.*|llms\.txt|robots\.txt)$/.test(a)),
      ["robots.txt"],
    );
    assert.equal(
      await readFile(join(dir, "robots.txt"), "utf8"),
      "User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n",
    );
  }
  for (const archivo of archivos.filter((a) => /\.(html|xml)$/.test(a))) {
    const texto = await readFile(join(dir, archivo), "utf8");
    assert.doesNotMatch(texto, /noindex|Texto pendiente|No publicado/i);
    if (!rutas.length)
      assert.doesNotMatch(
        texto,
        /<url>|Borrador|Génesis|metodologia|\/fuentes\/|acerca-de|en-el-principio|Skinner/i,
      );
  }
}

test("producción real publica exactamente las páginas y artículos publicados del repositorio", async () => {
  const { canon, fichas, redaccion } = cargarRepositorio(".");
  // La expectativa parte de los estados, sin usar las rutas de respaldo del sitio.
  const publicadas = new Map(
    fichas.filter((f) => f.estado === "publicado").map((f) => [f.pagina, f]),
  );
  const rutas: string[] = [];
  const articulos = new Map<string, string>();
  for (const ficha of publicadas.values()) {
    const { pagina } = ficha;
    const pieza = redaccion.get(pagina);
    if (
      institucionales.some((p) => p === pagina) &&
      pieza?.estado !== "publicado"
    )
      continue;
    const ruta = rutaFicha(ficha, canon, publicadas);
    if (!ruta) continue;
    if ("final" in ficha && !ficha.rotulo) {
      if (
        pieza?.estado !== "publicado" ||
        !("secciones" in pieza) ||
        !esSustancial(pieza)
      )
        continue;
      articulos.set(pagina, ruta);
    }
    rutas.push(ruta);
  }
  await construir("produccion", (dir) =>
    comprobarProduccion(dir, rutas, articulos),
  );
});

test("lanzamiento de Génesis 1 sin JavaScript", async (t) => {
  const raiz = await mkdtemp(".dist-verificacion-");
  t.after(() => rm(raiz, { recursive: true, force: true }));
  await copiarSitio(raiz);
  await prepararLanzamiento(raiz, "publicado");
  const libro = "/antiguo-testamento/genesis/";
  const capitulo = libro + "genesis-1-la-creacion/";
  const articulos = new Map([
    ["Gen.1.1", capitulo + "genesis-1-1-en-el-principio/"],
    ["Gen.1.2", capitulo + "genesis-1-2-desordenada-y-vacia/"],
    ["Gen.1.3", capitulo + "genesis-1-3-sea-la-luz/"],
    ["Gen.1.4", capitulo + "genesis-1-4-aparto-las-tinieblas/"],
    ["Gen.1.5", capitulo + "genesis-1-5-dia-y-noche/"],
  ]);
  const rutas = [
    "/",
    "/antiguo-testamento/",
    libro,
    capitulo,
    "/metodologia/",
    "/fuentes/",
    "/acerca-de/",
    "/privacidad/",
    ...articulos.values(),
  ];
  const { referencias, lectura } = cargarRepositorio(raiz);
  const ocultas = referencias.filter((r) => !articulos.has(r.origen) && r.nota);
  await construir(
    "produccion",
    async (dir) => {
      await comprobarProduccion(dir, rutas, articulos);
      const paginas = new Map(
        (await leerPaginas(dir)).map((p) => [p.ruta, p.html]),
      );
      paginas.set("/404.html", await readFile(join(dir, "404.html"), "utf8"));
      const archivos = await readdir(dir, { recursive: true });
      for (const [ruta, html] of paginas) {
        assert.equal(html.includes('src="/visita.js"'), ruta !== "/404.html");
        assert.match(html, /href="\/privacidad\/"/);
        for (const [, href] of html.matchAll(/\bhref="([^"]*)"/g)) {
          const url = new URL(decodificar(href), URL_CANONICA + ruta);
          if (url.origin !== URL_CANONICA) continue;
          const destino = paginas.get(url.pathname);
          assert.ok(
            destino || archivos.includes(url.pathname.slice(1)),
            ruta + " → " + href,
          );
          if (url.hash)
            assert.ok(
              destino?.includes(
                'id="' + decodeURIComponent(url.hash.slice(1)) + '"',
              ),
              ruta + " → " + href,
            );
        }
        assert.doesNotMatch(html, /aria-label="Capítulo [2-5]"/);
      }
      assert.match(
        paginas.get("/")!,
        new RegExp('<a [^>]*href="' + capitulo + '"'),
      );
      const versos = [
        ...paginas
          .get(capitulo)!
          .matchAll(/<article [^>]*id="v(\d+)".*?<\/article>/gs),
      ];
      assert.equal(versos.length, 31);
      for (const [i, [bloque, numero]] of versos.entries()) {
        assert.equal(numero, String(i + 1));
        const id = "Gen.1." + numero;
        assert.ok(textoPlano(bloque).includes(lectura.get(id)!), id);
        assert.match(bloque, /class="abrir"/);
        assert.deepEqual(
          [...bloque.matchAll(/<a [^>]*href="([^"]+)">Comentario<\/a>/g)].map(
            (m) => m[1],
          ),
          articulos.has(id) ? [articulos.get(id)] : [],
          id,
        );
      }
      for (const archivo of archivos.filter((a) =>
        /\.(html|md|txt|json|xml)$/.test(a),
      )) {
        const texto = await readFile(join(dir, archivo), "utf8");
        assert.doesNotMatch(texto, /\/genesis-(?:[2-5]|1-(?:6|9|26|27))-/);
        const contenido = decodificar(texto);
        for (const r of ocultas)
          assert.ok(!contenido.includes(r.nota!), archivo + " · " + r.origen);
      }
    },
    raiz,
  );
});

test("producción aislada publica solo fichas y textos revisados y publicados", async () => {
  const raiz = await mkdtemp(".dist-verificacion-");
  try {
    await copiarSitio(raiz);
    const guardar = async (ruta: string, dato: unknown) =>
      writeFile(join(raiz, ruta + ".json"), JSON.stringify(dato));
    for (const pagina of [
      "inicio",
      "antiguo",
      "Gen.1",
      "Gen.2",
      "fuentes",
      "metodologia",
    ]) {
      const ruta = "content/fichas/" + pagina;
      await guardar(
        ruta,
        revisada(
          esquemaFicha.parse(leerArchivo(join(raiz, ruta + ".json"))),
          "publicado",
        ),
      );
    }
    await guardar("data/fuentes/fixture", fuente);
    await mkdir(join(raiz, "content/portadas"), { recursive: true });
    const portada = esquemaPortada.parse({
      pagina: "inicio",
      afirmaciones: [
        {
          tipo: "historica",
          texto: "CENTINELA-PUBLICADO",
          fuentes: [{ id: fuente.id }],
        },
      ],
      fuentes: [fuente.id],
      estado: "borrador",
      revisadoPor: null,
      fechaRevision: null,
      huellaRevisada: null,
    });
    await guardar("content/portadas/inicio", revisada(portada, "publicado"));
    await guardar(
      "content/portadas/antiguo",
      revisada({
        ...portada,
        pagina: "antiguo",
        afirmaciones: [
          { ...portada.afirmaciones[0], texto: "CENTINELA-APROBADO" },
        ],
      }),
    );
    await writeFile(
      join(raiz, "content/comentarios/genesis/1/capitulo.yaml"),
      JSON.stringify({
        tipo: "capitulo",
        ancla: "Gen.1",
        asistidoPorIA: false,
        versionEsquema: 1,
        estado: "borrador",
        revisadoPor: null,
        fechaRevision: null,
        huellaRevisada: null,
        fuentes: [fuente.id],
        secciones: {
          explicacion: [
            {
              texto: "CENTINELA-BORRADOR",
              tipo: "historica",
              fuentes: [{ id: fuente.id }],
            },
          ],
        },
      }),
    );
    await guardar(
      "content/portadas/fuentes",
      revisada(
        {
          ...portada,
          pagina: "fuentes",
          fuentes: [],
          afirmaciones: [
            {
              tipo: "literaria",
              texto: "Ejemplo en [[ref:Gen.1.30]]",
              refs: ["Gen.1.30"],
            },
          ],
        },
        "publicado",
      ),
    );
    const ejemplos = [
      ["Gen.1.29-Gen.1.30", "genesis-1-29-30-un-pasaje"],
      ["Gen.1.30", "genesis-1-30-un-ejemplo"],
      ["Gen.1.31", "genesis-1-31-un-ejemplo"],
      ["Gen.2.1", "genesis-2-1-un-ejemplo"],
      ["Gen.1.9-Gen.1.13", "genesis-1-9-13-un-pasaje"],
    ];
    for (const [pagina, final] of ejemplos) {
      await guardar(
        "content/fichas/" + pagina,
        revisada(
          esquemaFicha.parse({
            ...esquemaFicha.parse(
              leerArchivo(join(raiz, "content/fichas/Gen.1.1.json")),
            ),
            pagina,
            final,
            titulo: final,
            descripcion: final,
          }),
          "publicado",
        ),
      );
      const comentario = revisada(
        esquemaComentario.parse({
          tipo: pagina.includes("-") ? "pericopa" : "versiculo",
          ancla: pagina,
          versionEsquema: 1,
          asistidoPorIA: false,
          estado: "borrador",
          fechaRevision: null,
          huellaRevisada: null,
          revisadoPor: null,
          fuentes: [fuente.id],
          secciones: {
            explicacion: portada.afirmaciones,
            contexto: portada.afirmaciones,
          },
        }),
        "publicado",
      );
      // La redacción del rango se revisó después de la ficha.
      if (pagina === "Gen.1.9-Gen.1.13")
        comentario.fechaRevision = "2026-12-28";
      await guardar("content/comentarios/" + pagina, comentario);
    }
    // Piezas que no deben salir: un artículo aprobado, una ficha y unas glosas en borrador.
    const sinPublicar = "genesis-2-2-un-secreto";
    await guardar(
      "content/fichas/Gen.2.2",
      revisada(
        esquemaFicha.parse({
          ...esquemaFicha.parse(
            leerArchivo(join(raiz, "content/fichas/Gen.1.1.json")),
          ),
          pagina: "Gen.2.2",
          final: sinPublicar,
          titulo: sinPublicar,
          descripcion: sinPublicar,
        }),
        "publicado",
      ),
    );
    await guardar(
      "content/comentarios/Gen.2.2",
      revisada(
        esquemaComentario.parse({
          tipo: "versiculo",
          ancla: "Gen.2.2",
          versionEsquema: 1,
          asistidoPorIA: false,
          estado: "borrador",
          fechaRevision: null,
          huellaRevisada: null,
          revisadoPor: null,
          fuentes: [fuente.id],
          secciones: {
            explicacion: [
              { ...portada.afirmaciones[0], texto: "CENTINELA-APROBADO" },
            ],
            contexto: portada.afirmaciones,
          },
        }),
      ),
    );
    await guardar("content/fichas/nuevo", {
      ...esquemaFicha.parse(
        leerArchivo(join(raiz, "content/fichas/nuevo.json")),
      ),
      titulo: "CENTINELA-FICHA",
      descripcion: "CENTINELA-FICHA",
    });
    const glosas = esquemaGlosas.parse(
      leerArchivo(join(raiz, "content/glosas/Gen.1.13.json")),
    );
    await guardar("content/glosas/Gen.1.13", {
      ...glosas,
      glosas: glosas.glosas.map((g) =>
        g.sentido ? g : { ...g, texto: "CENTINELA-GLOSA" },
      ),
    });
    await guardar("data/referencias/prueba", {
      origen: "Gen.1.30",
      destino: "Gen.1.31",
      tipo: "paralelo",
      procedencia: "editorial",
      nota: "NOTA DE PRUEBA",
    });
    await construir(
      "produccion",
      async (dir) => {
        const archivos = await readdir(dir, { recursive: true });
        const paginas = archivos.filter((a) => a.endsWith(".html"));
        assert.equal(paginas.length, 11);
        const leer = async (nombre: string) =>
          readFile(
            join(
              dir,
              paginas.find((p) => p.endsWith(nombre + "/index.html"))!,
            ),
            "utf8",
          );
        const [rango, antes, centro, despues] = await Promise.all(
          ejemplos.map(([, slug]) => leer(slug)),
        );
        const capitulo = await leer("genesis-1-la-creacion");
        assert.match(capitulo, /genesis-1-31-un-ejemplo\/">Comentario/);
        assert.match(capitulo, /genesis-1-29-30-un-pasaje\/">Comentario/);
        assert.match(antes, /genesis-1-31-un-ejemplo\/" rel="next"/);
        assert.match(despues, /genesis-1-31-un-ejemplo\/" rel="prev"/);
        assert.match(centro, /genesis-2-1-un-ejemplo\/" rel="next"/);
        assert.match(centro, /Citado en.*NOTA DE PRUEBA/s);
        assert.match(rango, /genesis-1-30-un-ejemplo\/">Comentario de/);
        assert.match(antes, /genesis-1-29-30-un-pasaje\/">Comentario de/);
        assert.match(rango, /#v28" rel="prev"/);
        const registro = await leer("fuentes");
        assert.equal(registro.match(/<cite>/g)?.length, 1);
        assert.ok(registro.includes(fuente.titulo));
        const inicio = await readFile(join(dir, "index.html"), "utf8");
        assert.match(inicio, /CENTINELA-PUBLICADO/);
        assert.ok(inicio.includes(fuente.titulo));
        const mapa = await readFile(join(dir, "sitemap-0.xml"), "utf8");
        assert.equal(mapa.match(/<loc>/g)?.length, 10);
        assert.equal(mapa.match(/<lastmod>2026-12-27<\/lastmod>/g)?.length, 9);
        const indice = JSON.parse(
          await readFile(join(dir, "agentes/v1/indice.json"), "utf8"),
        ) as ReturnType<typeof entrada>[];
        assert.deepEqual(
          indice.map((e) => e.osis).sort(),
          ejemplos.map(([osis]) => osis).sort(),
        );
        const encontrados = indice.filter((e) =>
          e.versiculos.includes("Gen.1.13"),
        );
        assert.equal(encontrados.length, 1);
        const [pasaje] = encontrados;
        assert.equal(pasaje.cita, "Génesis 1:9–13");
        assert.deepEqual(pasaje.versiculos, [
          "Gen.1.9",
          "Gen.1.10",
          "Gen.1.11",
          "Gen.1.12",
          "Gen.1.13",
        ]);
        assert.equal(pasaje.fechaRevision, "2026-12-28");
        assert.ok(
          mapa.includes(
            `<loc>${pasaje.html}</loc><lastmod>${pasaje.fechaRevision}</lastmod>`,
          ),
        );
        assert.equal(
          archivos.filter((a) => a.endsWith(".md")).length,
          indice.length,
        );
        for (const e of indice) {
          const md = await readFile(
            join(dir, new URL(e.markdown).pathname),
            "utf8",
          );
          assert.match(md, /CENTINELA-PUBLICADO/);
          assert.ok(md.includes(fuente.titulo));
          assert.doesNotMatch(md, /## Hebreo|Revisor ficticio/);
          if (e === pasaje)
            assert.match(md, /Génesis 1:9 — .*Génesis 1:13 — /s);
        }

        // CA-05: ningún archivo de texto lleva piezas sin publicar ni su dirección.
        for (const archivo of archivos.filter((a) => /\.[^/]+$/.test(a))) {
          const texto = await readFile(join(dir, archivo), "utf8");
          assert.doesNotMatch(
            texto,
            /CENTINELA-(APROBADO|BORRADOR|FICHA|GLOSA)|un-secreto|nuevo-testamento/,
            archivo,
          );
        }

        const datos = new Map(
          (await leerPaginas(dir)).map(({ ruta, html }) => [
            ruta,
            esquemaJsonLd.parse(leerJsonLd(html)[0])["@graph"],
          ]),
        );
        assert.deepEqual(
          [...datos.keys()].map((r) => URL_CANONICA + r).sort(),
          await leerMapa(dir),
        );
        for (const [, articulo] of datos.values()) {
          if (!articulo) continue;
          assert.equal(
            articulo.dateModified,
            articulo.url === pasaje.html ? "2026-12-28" : "2026-12-27",
          );
          for (const { name } of articulo.citation ?? [])
            assert.equal(name, fuente.titulo);
        }
        // Génesis sigue en borrador: el nivel no aparece en las migas del capítulo.
        const [migas] = datos.get(
          "/antiguo-testamento/genesis/genesis-1-la-creacion/",
        )!;
        assert.deepEqual(
          migas.itemListElement.map(({ name }) => name),
          ["Inicio", "Antiguo Testamento", "Génesis 1"],
        );

        assert.ok(
          (await readFile(join(dir, "robots.txt"), "utf8")).endsWith(
            `Sitemap: ${URL_CANONICA}/sitemap-index.xml\n`,
          ),
        );
        const llms = await readFile(join(dir, "llms.txt"), "utf8");
        assert.match(llms, /\n- Génesis\n {2}- \[Génesis 1\]\(https:/);
        assert.doesNotMatch(llms, /Génesis 3|metodologia|Open Scriptures/);
        for (const [, enlace] of llms.matchAll(/\]\((.*?)\)/g))
          assert.ok(
            datos.has(enlace.replace(URL_CANONICA, "")) ||
              enlace === URL_CANONICA + "/sitemap-index.xml" ||
              enlace === URL_CANONICA + "/agentes/v1/indice.json" ||
              indice.some((e) => e.markdown === enlace),
            enlace,
          );

        for (const archivo of paginas) {
          const html = await readFile(join(dir, archivo), "utf8");
          assert.doesNotMatch(
            html,
            /CENTINELA-(APROBADO|BORRADOR)|class="abrir"|Skinner|metodologia|acerca-de|en-el-principio|Revisor ficticio|noindex|Texto pendiente/,
          );
          if (archivo !== "404.html")
            assert.ok(
              mapa.includes(
                "<loc>" +
                  URL_CANONICA +
                  "/" +
                  archivo.replace(/index\.html$/, "") +
                  "</loc>",
              ),
            );
        }
      },
      raiz,
    );
  } finally {
    await rm(raiz, { recursive: true, force: true });
  }
});

test("presupuesto por página y estimación de Génesis 1, HTML y CSS con paisaje y tema incluidos", async () => {
  if (modoBuild !== "test") return;
  const archivos = await readdir("dist", { recursive: true });
  const htmls = await Promise.all(
    archivos
      .filter((a) => a.endsWith(".html"))
      .map((a) => readFile(join("dist", a), "utf8")),
  );
  const tema = await readFile("dist/tema.js");
  assert.ok(tema.length < 1024);
  for (const pagina of htmls) {
    assert.match(
      pagina,
      /<head>.*<script src="\/tema.js"><\/script>.*<\/head>/s,
    );
    assert.doesNotMatch(pagina, /<script>/);
    const recursos = await Promise.all(
      [...pagina.matchAll(/rel="stylesheet" href="([^"]+)"/g)].map((m) =>
        readFile(join("dist", m[1])),
      ),
    );
    const archivos = [Buffer.from(pagina), tema, ...recursos];
    const gzip = archivos.reduce((t, b) => t + gzipSync(b).length, 0);
    if (pagina.includes('class="pieza"'))
      console.log(
        "Artículo",
        pagina.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1]?.trim(),
        {
          gzip,
          bytes: Buffer.concat(archivos).length,
        },
      );
    assert.ok(gzip < 200000);
  }
  const html = htmls.find((h) => h.includes('data-osis="Gen.1.1"'))!;
  const css = await readFile(
    join("dist", html.match(/rel="stylesheet" href="([^"]+)"/)![1]),
  );
  const articulos = html.match(/<article .*?<\/article>/gs)!;
  const muestra = articulos.slice(0, 5).join("");
  const base = html.replace(/<section popover.*?<\/section>/gs, "");
  assert.ok(!base.includes("<section popover"));
  const peso = (texto: string) => gzipSync(texto).length;
  const total = peso(html) + peso(css.toString()) + gzipSync(tema).length;
  const sinFichas = peso(base) + peso(css.toString()) + gzipSync(tema).length;
  const fichas = articulos.filter((a) => a.includes("<section popover")).length;
  const estimacion =
    sinFichas + ((total - sinFichas) * articulos.length) / fichas;
  console.log({
    bytesSinComprimir: Buffer.byteLength(html) + css.length + tema.length,
    gzip: total,
    fichas,
    bloque1a5: peso(muestra),
    estimacion31: Math.round(estimacion),
  });
  assert.ok(total < 200000);
});
