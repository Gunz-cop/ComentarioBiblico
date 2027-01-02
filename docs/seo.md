# Direcciones y fichas del silo

[DEC-018](decisiones/registro.md#dec-018) y [DEC-019](decisiones/registro.md#dec-019) · [Requisitos §4 y §5](requisitos.md#4-arquitectura-de-información-y-urls)

## Recorrido

Inicio, portales, libro, capítulo y versículo reúnen primero los enlaces disponibles y después el texto editorial neutral con fuentes. «Próximamente» aparece una sola vez por grupo de elementos sin enlace. El capítulo reúne el texto bíblico, la ficha de hebreo y los enlaces. El comentario completo se lee en un artículo independiente.

Cuando un artículo tiene preguntas de lectores, «Preguntas frecuentes» figura después de «Explicación» en el índice y en la página. El enlace del índice apunta a `#preguntas`. El HTML inicial incluye cada pregunta como subtítulo y la respuesta completa, sin desplegables ni marcado `FAQPage`.

Solo `src/dominio/rutas.ts` construye las direcciones. Se conserva la barra final antes de cualquier fragmento.

| Nivel | Ejemplo |
|---|---|
| Inicio | `/` |
| Portales | `/antiguo-testamento/`, `/nuevo-testamento/`, `/libros-apocrifos/` |
| Libro | `/antiguo-testamento/genesis/` |
| Capítulo | `/antiguo-testamento/genesis/genesis-1-la-creacion/` |
| Artículo | `/antiguo-testamento/genesis/genesis-1-la-creacion/genesis-1-1-en-el-principio/` |
| Rango ilustrativo | `/antiguo-testamento/genesis/genesis-1-la-creacion/genesis-1-4-5-dia-y-noche/` |
| Ancla | `/antiguo-testamento/genesis/genesis-1-la-creacion/#v3` |

El canon determina el portal y el slug del libro. Un deuterocanónico siempre depende de Libros apócrifos. El MVP conserva los 66 libros y solo carga texto de Génesis 1–5. Génesis 6–50 queda sin ficha ni página.

Cada versículo enlaza primero a su artículo, después al del rango que lo contiene y, en su defecto, al ancla del capítulo disponible. Sin destino se muestra texto plano. Dos rangos publicados no pueden compartir un versículo. Un rango tiene una sola URL bajo el capítulo inicial. Si cruza capítulos se incluye también el segundo número de capítulo, como en `genesis-1-31-2-3-el-septimo-dia`.

El título de la ficha y la dirección se editan por separado. El título «Génesis 1:4, apartó la luz de las tinieblas: significado» conserva el final `genesis-1-4-aparto-las-tinieblas` bajo el mismo capítulo.

**RF-012** protege las URL publicadas, incluidos los segmentos de los que dependen los descendientes. Si un cambio es inevitable, se requiere redirección 301.

## Una ficha por página

Guardar una pieza JSON o YAML en `content/fichas/`. El nombre del archivo facilita la búsqueda. La clave es `pagina`.

| Campo | Regla |
|---|---|
| `pagina` | `inicio`, `antiguo`, `nuevo`, `apocrifos`, `metodologia`, `fuentes`, `acercaDe` o cita OSIS canónica de libro, capítulo, versículo o rango |
| `final` | Obligatorio exclusivamente para capítulo y artículo. Se escribe a mano y se conserva al cambiar el título |
| `titulo` | Único, hasta 60 caracteres |
| `descripcion` | Única. Aprovecha entre 120 y 155 caracteres y nombra lo que se encuentra en la página |
| `principal` | Palabra clave principal obligatoria |
| `secundarias` | Lista opcional de otras palabras clave |
| `estado`, `revisadoPor`, `fechaRevision`, `huellaRevisada` | Al crear la ficha, `borrador` y tres valores `null` |

El final empieza por el slug del libro y los números exactos de la cita. Siguen de dos a cinco palabras en minúsculas de la a a la z, sin tildes ni eñes. Separar cada elemento con un guion simple.

`npm run validar` comprueba la cobertura de inicio, portales, libros y capítulos con texto y de cada artículo, incluidos los borradores. Rechaza citas y finales incompatibles, páginas o direcciones repetidas, títulos y descripciones duplicados o demasiado largos. Para detectar duplicados normaliza mayúsculas, espacios y Unicode NFC.

Una ficha puede preceder al artículo. Para registrar la revisión humana se usa `npm run editorial:aprobar -- content/fichas/Gen.1.json --revisor "Nombre"`. Un cambio sustancial requiere volver a borrador y renovar la revisión. En producción `esPublicable` exige estado `publicado`. El artículo requiere además un comentario sustancial publicado y la ficha publicada del capítulo inicial.

## Lo que leen buscadores y asistentes

| Salida | Contenido | Cuándo existe |
|---|---|---|
| Metadatos | Título, descripción, canónica y Open Graph básico, desde la ficha | En cada página, salvo la 404 |
| JSON-LD | Migas en todas. `Article` en libro, capítulo y versículo, con fecha de revisión, edición y fuentes citadas ([CT-12](sdd/SDD-001-arquitectura-mvp.md#312-ct-12--json-ld)) | En cada página, salvo la 404 |
| `sitemap-index.xml` y `sitemap-0.xml` | Las páginas publicadas | Con alguna página publicada y fuera de `preview` |
| `robots.txt` | Permite rastrear, declara `Content-Signal: search=yes, ai-input=yes, ai-train=no` y anuncia el mapa del sitio si existe | Siempre |
| `/agentes/v1/indice.json` | Lista de artículos por cita y cobertura OSIS | Con artículos visibles y fuera de `preview` |
| `/agentes/…/index.md` | Lectura del artículo con fuentes, en `/agentes` + su ruta (DEC-027) | Por cada artículo visible y fuera de `preview` |
| `llms.txt` | Propósito, metodología, libros, capítulos y licencias ([CT-13](sdd/SDD-001-arquitectura-mvp.md#313-ct-13--llmstxt)) | Con Inicio publicado y fuera de `preview` |

Todas salen de las mismas piezas visibles que el HTML. Cambiar el título o la descripción de una ficha los actualiza en la página, en Open Graph, en el JSON-LD y en `llms.txt`.

## Buscar, leer y citar

1. Sigue el enlace de `llms.txt` a `/agentes/v1/indice.json`. El JSON es una lista. Cada objeto contiene `osis` (versículo o rango), `cita` en español, `versiculos` (lista de identificadores OSIS individuales), `titulo`, `descripcion`, las URL absolutas `html` y `markdown` y `fechaRevision` (AAAA-MM-DD o `null`).
2. Para «Génesis 1:13» busca primero `osis === "Gen.1.13"` y después `versiculos.includes("Gen.1.13")`. Un artículo de Génesis 1:9–13 tendría `osis` igual a `Gen.1.9-Gen.1.13` y cubriría los cinco identificadores. El ejemplo ilustra la búsqueda, sin presuponer que ya esté publicado.
3. Abre `markdown`, también anunciado en el HTML mediante `rel="alternate" type="text/markdown"`. La primera línea es la canónica `html`. Cita esa dirección y distingue la RV1909 del comentario y de las glosas editoriales. Cada llamada numerada remite a una obra en «Fuentes». Conserva el localizador y el enlace cuando consten en los datos.

El HTML y el Markdown comparten la preparación del artículo, incluidos los encabezados, el cuadro «Quién lo lee cómo», las Biblias comparadas, las atribuciones y la regla que oculta todo el hebreo de un versículo con glosas pendientes. En producción sin artículos no hay índice, Markdown ni enlaces a ellos. El modo `test` permite comprobar borradores en `example.invalid`. La ruta `/datos/v1/` sigue reservada fuera del MVP.

El sitemap solo incluye páginas HTML indexables. Su `lastmod` usa la revisión más reciente de las piezas visibles de la página (ficha, redacción y glosas), igual que `Article.dateModified` y el índice. Si falta revisión se omite. La compilación nunca aporta una fecha.

**Verificado en F5a.** Una sola regla `/agentes/*index.md` en `public/_headers` sirve todos los artículos. Wrangler local sustituye `:splat` por la ruta entre el prefijo y `index.md`, incluida la barra final. El resultado es `Link: <https://versiculointerlineal.com/:splat>; rel="canonical"` con la URL del HTML, junto con `Content-Type: text/markdown; charset=utf-8` y `X-Robots-Tag: noindex`. La prueba `npm run test:infra` comprueba la respuesta de Génesis 1:1 y el `noindex` del índice.

## Borradores iniciales

| Página | Principal | Secundarias | Final |
|---|---|---|---|
| Inicio | biblia interlineal | comentario bíblico; biblia interlineal hebreo español | — |
| Antiguo | antiguo testamento | libros del antiguo testamento; cuántos libros tiene el antiguo testamento | — |
| Nuevo | nuevo testamento | libros del nuevo testamento | — |
| Apócrifos | libros apócrifos | libros apócrifos de la biblia; libros deuterocanónicos | — |
| Gen | libro de génesis | génesis biblia; quién escribió el libro de génesis; resumen del libro de génesis | — |
| Gen.1 | génesis 1 | la creación del mundo; génesis 1 explicación | genesis-1-la-creacion |
| Gen.2 | génesis 2 | jardín del edén; génesis 2 explicación | genesis-2-jardin-del-eden |
| Gen.3 | adán y eva | génesis 3; génesis 3 explicación | genesis-3-adan-y-eva |
| Gen.4 | caín y abel | génesis 4; génesis 4 explicación | genesis-4-cain-y-abel |
| Gen.5 | génesis 5 | descendientes de adán y eva; génesis 5 explicación | genesis-5-descendientes-de-adan |
| Gen.1.1 | génesis 1 1 | quién creó a Dios; elohim significado; bereshit significado; en el principio; génesis 1 1 explicación | genesis-1-1-en-el-principio |
| Gen.1.2 | génesis 1 2 | tohu va bohu; ruaj significado; qué significa abismo; teoría de la brecha | genesis-1-2-desordenada-y-vacia |
| Gen.1.3 | génesis 1 3 | qué luz creó Dios el primer día; sea la luz en hebreo | genesis-1-3-sea-la-luz |
| Gen.1.4 | génesis 1 4 | qué separó Dios el primer día | genesis-1-4-aparto-las-tinieblas |
| Gen.1.5 | génesis 1 5 | qué creó Dios el primer día; los días de la creación; cuántos días duró la creación | genesis-1-5-dia-y-noche |

Los [títulos y descripciones](../content/fichas/) quedan sujetos a revisión editorial.
