# UX-002 · Portales del silo

Empezar en [Inicio](hub-inicio.html). Las tarjetas preceden al texto editorial. Los accesos apagados no tienen enlace. Nuevo Testamento y Libros apócrifos son entradas futuras sin contenido ni URL asignada. Los 39 libros proceden del canon del proyecto. Se reúnen los dos grupos de profetas en uno y se conservan su orden y los recuentos. Los cinco nombres de capítulos los proporcionó el propietario.

El capítulo reúne los enlaces a los artículos. La lectura conserva Sierra y el botón «Hebreo» abre la ficha de Ramo en la paleta de Sierra. Las alternativas A, B y C siguen disponibles más abajo.

| Página local | Ruta prevista | 360 px cerrado / abierto | 1280 px cerrado / abierto |
|---|---|---:|---:|
| [Inicio](hub-inicio.html) | `/` | 123 760 B | 123 760 B |
| [Antiguo Testamento](hub-antiguo-testamento.html) | `/antiguo-testamento/` | 128 838 B | 128 838 B |
| [Génesis](hub-genesis.html) | `/antiguo-testamento/genesis/` | 127 801 B | 127 801 B |
| [Capítulo](final-capitulo.html) | `/antiguo-testamento/genesis/genesis-1-la-creacion/` | 181 000 / 255 208 B | 181 000 / 255 208 B |
| [Artículo](final-comentario.html) | `/antiguo-testamento/genesis/genesis-1-la-creacion/genesis-1-1-en-el-principio/` | 210 497 B | 212 976 B |

Peso acumulado en bytes locales, sin compresión HTTP ni caché previa, incluido cada recurso solicitado una vez en Chromium. En el artículo ya hay hebreo y transliteración en la prosa. Por eso abrir la ficha no añade fuentes. En móvil se omite el paisaje del artículo.

Las rutas son propuestas. Los enlaces reales se resuelven entre archivos locales. Las migas llegan hasta la página actual. Los capítulos 2–5 reutilizan Sierra con migas y regreso al capítulo 1 aprobado. Desde el artículo se vuelve a `#v1` o se avanza a `#v2`. El resumen sigue al versículo 31.

«Palabra por palabra» y la ficha comparten las glosas de F2b. Solo se omite U+0591–U+05AF al presentar el hebreo en las páginas aprobadas. El corpus, la derivación y las alternativas originales de comparación conservan sus acentos. Sucesos, profecía y referencias cruzadas aparecen en el artículo y su índice únicamente si tienen contenido. La ficha se desplaza 48 px en 360 ms y cambia de opacidad en 280 ms al abrir y cerrar. Se respeta la preferencia de movimiento reducido.

El [borrador local](comentario.html) proporciona la explicación, las notas y las tres referencias. Cada llamada enlaza con su fuente y permite volver. La fecha de revisión queda pendiente. El resumen del capítulo y los bloques de [relleno neutro](muestra.txt) se identifican como «Texto de muestra». No se atribuye ninguna interpretación a una fuente nueva. La sección de otras lecturas sirve únicamente para evaluar el diseño.

## Propuestas para requisitos v0.1

Texto propuesto para [docs/requisitos.md](../../docs/requisitos.md), pendiente de aprobación. No se ha editado ese archivo.

| Apartado | Motivo | Redacción propuesta |
|---|---|---|
| §4.2 y RF-011 | Las nuevas rutas incluyen el testamento, que RF-011 excluye. | La URL del libro DEBE incluir el testamento. El capítulo y el artículo DEBEN anidarse como en la tabla anterior con segmentos descriptivos estables. Se mantiene RF-012 para toda URL publicada. |
| RF-020–023 | Portales con navegación prioritaria. | Mostrar los accesos antes de los textos editoriales. Inicio ofrecerá los tres grupos previstos. Los destinos pendientes irán sin enlace y con un único aviso por grupo. |
| Perfil de lector general, §3 | Hoy presupone desplegar la explicación. | Leer el capítulo de corrido, abrir un comentario desde el versículo y volver al mismo punto. |
| Jerarquía, §4.1 | Distinguir un rango de su artículo. | Las perícopas pueden marcarse como rangos del capítulo. Cada comentario publicado tiene página editorial propia. El capítulo enlaza los artículos desde los pasajes correspondientes. |
| RF-025 | Exige introducir la estructura y mostrar comentarios de perícopa dentro del capítulo. | Después del último versículo DEBE aparecer un resumen de una frase. El capítulo DEBE reunir los enlaces a los artículos disponibles, sin incluir su cuerpo. |
| RF-026 | Obliga a desplegar el comentario en línea. | Cuando haya interlineal, «Hebreo» DEBE abrir sin JavaScript una ficha con el versículo en español, el original completo, las palabras y el análisis desplegable. No se mostrarán acciones sin contenido. |
| RF-027 | Actualizar la etiqueta del enlace. | Solo los versículos con artículo publicado DEBEN mostrar el enlace «Comentario» a su página propia. |
| RF-030 | El orden actual sitúa el interlineal completo antes de la explicación. | El artículo DEBE incluir migas, titular, entradilla, versículo destacado con acceso a la misma ficha de hebreo, palabras con glosas visibles e índice breve. Seguirán explicación, notas lingüísticas, otras lecturas, sucesos, profecía, referencias cruzadas con las inversas calculadas, fuentes y ficha editorial con estado, fecha de revisión, uso de IA y procedencia. Se omitirán secciones vacías. Las llamadas numeradas DEBEN remitir a las fuentes conservando la clasificación de cada afirmación. |

RF-032 es compatible si se conserva el enlace al rango de la perícopa. Si existe comentario sobre el rango, se propone añadir «El rango DEBE enlazar a su artículo cuando esté publicado». La URL de un eventual artículo de perícopa queda por definir. RF-014, RF-024, RF-028, RF-029 y RF-031 se mantienen. Al ser el primer versículo no hay anterior. El borrador es solo para revisión privada y no cambia RE-030 ni RE-050.

## Pruebas y capturas de la ronda final

Con las dependencias descritas al final del documento, ejecutar desde la raíz:

```sh
node prototipos/ux-002/generar.mjs
node prototipos/ux-002/verificar-final.mjs
```

El generador produce 20 páginas. Las pruebas de los cinco niveles usan capturas sin movimiento. Se comprobó por separado la entrada y la salida en Chromium con ambas preferencias. El verificador comprueba los cuatro anchos en ambos temas sin JavaScript en Chromium y Firefox, las fichas, el teclado, los enlaces de las llamadas, la navegación, los controles de 44 px y el desbordamiento. Axe se inyecta aparte en Chromium a 360 y 1280 px. Se midieron 66 caracteres de media por línea completa en los párrafos de muestra a 1280 px. El ancho se adapta en móvil. No se probó en un iPhone físico.

| Página | Ancho | Claro | Oscuro |
|---|---:|---|---|
| Inicio | 360 | [inicio](capturas/hub-inicio-360-claro-cerrado.png) · [completo](capturas/hub-inicio-360-claro-completo.png) | [inicio](capturas/hub-inicio-360-oscuro-cerrado.png) · [completo](capturas/hub-inicio-360-oscuro-completo.png) |
| Inicio | 1280 | [inicio](capturas/hub-inicio-1280-claro-cerrado.png) · [completo](capturas/hub-inicio-1280-claro-completo.png) | [inicio](capturas/hub-inicio-1280-oscuro-cerrado.png) · [completo](capturas/hub-inicio-1280-oscuro-completo.png) |
| Antiguo Testamento | 360 | [inicio](capturas/hub-antiguo-testamento-360-claro-cerrado.png) · [completo](capturas/hub-antiguo-testamento-360-claro-completo.png) | [inicio](capturas/hub-antiguo-testamento-360-oscuro-cerrado.png) · [completo](capturas/hub-antiguo-testamento-360-oscuro-completo.png) |
| Antiguo Testamento | 1280 | [inicio](capturas/hub-antiguo-testamento-1280-claro-cerrado.png) · [completo](capturas/hub-antiguo-testamento-1280-claro-completo.png) | [inicio](capturas/hub-antiguo-testamento-1280-oscuro-cerrado.png) · [completo](capturas/hub-antiguo-testamento-1280-oscuro-completo.png) |
| Génesis | 360 | [inicio](capturas/hub-genesis-360-claro-cerrado.png) · [completo](capturas/hub-genesis-360-claro-completo.png) | [inicio](capturas/hub-genesis-360-oscuro-cerrado.png) · [completo](capturas/hub-genesis-360-oscuro-completo.png) |
| Génesis | 1280 | [inicio](capturas/hub-genesis-1280-claro-cerrado.png) · [completo](capturas/hub-genesis-1280-claro-completo.png) | [inicio](capturas/hub-genesis-1280-oscuro-cerrado.png) · [completo](capturas/hub-genesis-1280-oscuro-completo.png) |
| Resumen al pie | 360 | [inicio](capturas/final-capitulo-360-claro-cerrado.png) · [completo](capturas/final-capitulo-360-claro-completo.png) | [inicio](capturas/final-capitulo-360-oscuro-cerrado.png) · [completo](capturas/final-capitulo-360-oscuro-completo.png) |
| Resumen al pie | 1280 | [inicio](capturas/final-capitulo-1280-claro-cerrado.png) · [completo](capturas/final-capitulo-1280-claro-completo.png) | [inicio](capturas/final-capitulo-1280-oscuro-cerrado.png) · [completo](capturas/final-capitulo-1280-oscuro-completo.png) |
| Capítulo | 360 | [cerrado](capturas/final-capitulo-360-claro-cerrado.png) · [abierto](capturas/final-capitulo-360-claro-abierto.png) | [cerrado](capturas/final-capitulo-360-oscuro-cerrado.png) · [abierto](capturas/final-capitulo-360-oscuro-abierto.png) |
| Capítulo | 1280 | [cerrado](capturas/final-capitulo-1280-claro-cerrado.png) · [abierto](capturas/final-capitulo-1280-claro-abierto.png) | [cerrado](capturas/final-capitulo-1280-oscuro-cerrado.png) · [abierto](capturas/final-capitulo-1280-oscuro-abierto.png) |
| Artículo | 360 | [cerrado](capturas/final-comentario-360-claro-cerrado.png) · [abierto](capturas/final-comentario-360-claro-abierto.png) · [completo](capturas/final-comentario-360-claro-completo.png) | [cerrado](capturas/final-comentario-360-oscuro-cerrado.png) · [abierto](capturas/final-comentario-360-oscuro-abierto.png) · [completo](capturas/final-comentario-360-oscuro-completo.png) |
| Artículo | 1280 | [cerrado](capturas/final-comentario-1280-claro-cerrado.png) · [abierto](capturas/final-comentario-1280-claro-abierto.png) · [completo](capturas/final-comentario-1280-claro-completo.png) | [cerrado](capturas/final-comentario-1280-oscuro-cerrado.png) · [abierto](capturas/final-comentario-1280-oscuro-abierto.png) · [completo](capturas/final-comentario-1280-oscuro-completo.png) |

---

# UX-002 · Primera ronda de alternativas

**Recomiendo A para la primera visita desde el teléfono.** Al encontrar el número 3, por ejemplo, se ve «Hebreo» justo debajo del versículo. Un toque muestra el original y las glosas. Otro en la fila de una palabra revela su análisis sin saltar a otra tabla. La contrapartida es que el despliegue desplaza hacia abajo el versículo siguiente.

Abrir [A · Sierra](a.html), [B · Órbita](b.html) o [C · Ramo](c.html) en un navegador actual con la carpeta completa. Los números de capítulo llevan a páginas locales con Génesis 1–5. Solo hay interlineal en 1:1–5 y comentario en 1:1. Se puede cambiar de tema con la luna o el sol. Cada página parte de la preferencia del sistema.

| Diseño | Inicio de 1:1 | Acceso al hebreo y al análisis | Ventaja y coste |
|---|---:|---|---|
| [Actual · UX-001](https://github.com/Gunz-cop/ComentarioBiblico/blob/9cc6810d1601baccf4446f207507703173d53cbc/prototipos/ux-001/genesis-1.html) | 639 px | Desplegable, palabras en línea y tabla aparte | Excelente trazabilidad. Los avisos y la leyenda retrasan el acceso a la primera glosa. |
| [A · Sierra](capturas/a-360-claro-abierto.png) | 270 px | Desplegable por versículo, glosas en columna y análisis en la misma fila | La acción se repite justo donde se necesita. Un pasaje largo abierto ocupa mucho alto. |
| [B · Órbita](capturas/b-360-claro-abierto.png) | 349 px | Selector superior para 1–5, mosaico de palabras de derecha a izquierda | Permite estudiar cinco versículos seguidos. Para cambiar de modo desde el quinto hay que volver arriba. |
| [C · Ramo](capturas/c-360-claro-abierto.png) | 379 px | Ficha inferior en móvil y panel centrado en escritorio | Al cerrar se recupera el lugar de lectura. La ficha tapa parte del español. |

Medí el borde superior del primer versículo en Chromium a 360 × 800, con las fuentes cargadas, al inicio de la página. UX-001 se midió con sus avisos provisionales, que explican parte de la diferencia. El [sistema visual del PR #10](https://github.com/Gunz-cop/ComentarioBiblico/pull/10) y el [prototipo del PR #12](https://github.com/Gunz-cop/ComentarioBiblico/pull/12) siguen siendo propuestas. La recomendación es una evaluación de diseño. Falta observar a lectores reales buscando una palabra en un iPhone.

## Referentes observados en móvil

Revisión del 27 de diciembre de 2026 en Chromium, ventana de 390 × 844 píxeles CSS con emulación móvil y táctil. Inspeccioné la primera pantalla y otra tras desplazar la página. Las observaciones describen esas vistas, incluidas las barreras que aparecieron. Los tres dibujos SVG, los iconos y la maquetación son propios.

| Página abierta | Idea que aprovecharía | Qué evitaría |
|---|---|---|
| [Bible Hub · interlineal](https://biblehub.com/interlinear/genesis/1.htm) | Mantener juntos el hebreo y su glosa al cambiar de renglón, como en B. | Los códigos de análisis siempre visibles compiten con la traducción y son diminutos. |
| [Blue Letter Bible · Gn 1:1](https://www.blueletterbible.org/kjv/gen/1/1/t_conc_1001) | Una fila por palabra con el hebreo a la derecha. La mirada puede bajar por la columna de significados, como en A. | La columna intermedia de códigos estrecha ambos textos. Hay que pasar muchas herramientas para llegar a la tabla. |
| [Bible Gateway · Génesis 1](https://www.biblegateway.com/passage/?search=Genesis%201&version=RVR1960) | Dejar juntos el capítulo y la edición y mantener una jerarquía clara entre número y prosa. | Las barras de búsqueda, pestañas y acciones apiladas retrasan la lectura. |
| [Sefaria · Genesis 1](https://www.sefaria.org/Genesis.1?lang=bi) | Emparejar los idiomas por pasaje, con la edición próxima al título. | La solicitud de donación y el aviso de cookies tapaban el texto. La observación del lector fue parcial. |
| [STEP Bible · Genesis 1](https://www.stepbible.org/?q=version=ESV%7Creference=Gen.1) | Los números discretos permiten seguir el capítulo de corrido. | La visita guiada inicial bloqueaba el pasaje. Limitaría los iconos que requieren explicación. |
| [Standard Ebooks · Pride and Prejudice](https://standardebooks.org/ebooks/jane-austen/pride-and-prejudice/text/chapter-1) | La sangría y el interlineado distinguen párrafos sin encajonarlos. | El espacio alrededor del número de capítulo consume varias líneas en una pantalla pequeña. |
| [A List Apart · Responsive Web Design](https://alistapart.com/article/responsive-web-design/) | Diferenciar la prosa y los metadatos mediante familia y peso, como en A y C. | Una ilustración alta seguida de una cita tan grande desplaza el cuerpo del artículo. |
| [Project Gutenberg · Pride and Prejudice](https://www.gutenberg.org/files/1342/1342-h/1342-h.htm) | Dar acceso a los capítulos desde el principio. | La sucesión de portadas y facsímiles antes del texto y los enlaces muy juntos del índice. |
| [Wikipedia · Don Quijote de la Mancha](https://es.wikipedia.org/wiki/Don_Quijote_de_la_Mancha) | Separar el índice de la columna de lectura cuando hay suficiente espacio, como en C. | En esta visita se escaló la vista de escritorio con dos laterales y letra muy pequeña. |
| [Scripture4All · Hebrew Interlinear Bible](https://www.scripture4all.org/OnlineInterlinear/Hebrew_Index.htm) | Selección directa de capítulo por número. Solo se evaluó el índice. | Una cuadrícula de enlaces tan densa obliga a ampliar para acertar. |

Otros intentos excluidos de la comparación. [YouVersion](https://www.bible.com/es/bible/149/GEN.1.RVR1960) se quedó en «Client Challenge», [BibliaTodo](https://www.bibliatodo.com/interlineal/genesis-1-1) devolvió 403 y las rutas de [Bíblia On](https://www.bibliaon.com/es/genesis_1/) y [BibleTools](https://www.bibletools.org/index.cfm/fuseaction/Interlinear.showVerse/bibleBook/Gen/bibleChapter/1/verse/1) mostraron páginas de error. [Bible.is](https://www.bible.is) redirigió a la promoción de la aplicación. La [vista de 1:1 de Bible Hub](https://biblehub.com/interlinear/genesis/1-1.htm) pertenece al mismo sitio que su interlineal del capítulo.

## Contenido y procedencia

- Base de comparación y generación en `main` a `349f03f`. Las 15 páginas son estáticas y quedan aisladas de Astro. No requieren JavaScript ni tienen llamadas externas.
- Los 138 versículos proceden de [RV1909](../../data/ediciones/rv1909/meta.json), dominio público, eBible.org vía seven1m/open-bibles. Se aplica [textoVisible](../../src/contratos/texto.ts) con la política del repo, incluida la sustitución «crió» por «creó». La edición se puede desplegar para consultar la nota de 1:1.
- La línea completa usa [tokensGraficos](../../src/contratos/interlineal.ts). Se mantienen vocales, acentos, signos visibles y maqaf. Las 52 palabras conservan su orden y se analizan individualmente. Cada uno de los 76 segmentos se asocia con su [glosa en borrador](../../content/glosas) por ID e índice. La [transliteración](../../src/dominio/derivacion/transliteracion.ts) y el [análisis](../../src/dominio/derivacion/morfologia.ts) se derivan con F2b.
- [Open Scriptures Hebrew Bible](https://github.com/openscriptures/morphhb) aporta el texto WLC de dominio público y los lemas y la morfología bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se usa la [revisión importada y corregida por el proyecto](../../data/original/oshb/meta.json).
- [Comentario](comentario.html) extraído del cuerpo del comentario de 1:1 en el archivo de UX-001 enlazado arriba. Se mantienen las notas y referencias, con el rótulo «Borrador». El cambio de nivel del encabezado conserva el texto. Ninguna glosa ni comentario se da por aprobado.

## Peso por página

Bytes locales de cada documento abierto desde cero en Chromium a 360 px. Se suma cada recurso una vez, incluidos HTML, CSS, SVG y fuentes solicitadas, sin compresión HTTP. Las capturas, los scripts, el fragmento de comentario y las licencias no se descargan al leer.

| Diseño | Gn 1 cerrado | Gn 1 con hebreo | Gn 2 | Gn 3 | Gn 4 | Gn 5 |
|---|---:|---:|---:|---:|---:|---:|
| A | 174 961 | 241 893 | 118 808 | 118 966 | 119 281 | 120 182 |
| B | 93 553 | 167 761 | 47 384 | 47 542 | 47 857 | 48 758 |
| C | 206 595 | 280 803 | 155 338 | 155 496 | 155 811 | 156 712 |

[Fuentes locales y licencias SIL OFL 1.1](fonts/), archivos WOFF2 sin modificar de [Fontsource](https://fontsource.org/). A usa Newsreader y DM Sans, B Manrope y C Fraunces, Literata y DM Sans. Las tres usan Noto Serif Hebrew y Noto Sans para la transliteración. Paquetes variables 6.0.1 para Newsreader, Fraunces y Literata, 6.0.0 para DM Sans y Manrope. Paquetes estáticos 6.0.0 para Noto Serif Hebrew y 6.0.1 para Noto Sans.

## Capturas

Cada pareja muestra la primera pantalla al entrar y tras abrir 1:1. En B se abre el conjunto 1–5. Se conserva el mismo tamaño de ventana para comparar cuánto se alcanza a ver.

| Diseño | 360 × 800 · claro | 360 × 800 · oscuro | 1280 × 900 · claro | 1280 × 900 · oscuro |
|---|---|---|---|---|
| A | [cerrado](capturas/a-360-claro-cerrado.png) · [abierto](capturas/a-360-claro-abierto.png) | [cerrado](capturas/a-360-oscuro-cerrado.png) · [abierto](capturas/a-360-oscuro-abierto.png) | [cerrado](capturas/a-1280-claro-cerrado.png) · [abierto](capturas/a-1280-claro-abierto.png) | [cerrado](capturas/a-1280-oscuro-cerrado.png) · [abierto](capturas/a-1280-oscuro-abierto.png) |
| B | [cerrado](capturas/b-360-claro-cerrado.png) · [abierto](capturas/b-360-claro-abierto.png) | [cerrado](capturas/b-360-oscuro-cerrado.png) · [abierto](capturas/b-360-oscuro-abierto.png) | [cerrado](capturas/b-1280-claro-cerrado.png) · [abierto](capturas/b-1280-claro-abierto.png) | [cerrado](capturas/b-1280-oscuro-cerrado.png) · [abierto](capturas/b-1280-oscuro-abierto.png) |
| C | [cerrado](capturas/c-360-claro-cerrado.png) · [abierto](capturas/c-360-claro-abierto.png) | [cerrado](capturas/c-360-oscuro-cerrado.png) · [abierto](capturas/c-360-oscuro-abierto.png) | [cerrado](capturas/c-1280-claro-cerrado.png) · [abierto](capturas/c-1280-claro-abierto.png) | [cerrado](capturas/c-1280-oscuro-cerrado.png) · [abierto](capturas/c-1280-oscuro-abierto.png) |

| Sierra | Órbita | Ramo |
|---|---|---|
| ![A con filas bajo el versículo](capturas/a-360-claro-abierto.png) | ![B con mosaico en orden hebreo](capturas/b-360-claro-abierto.png) | ![C con la ficha de 1:1](capturas/c-360-claro-abierto.png) |

## Reproducción

Desde la raíz del repositorio con la versión de Node de `.nvmrc` y las dependencias del proyecto.

```sh
npm ci
npx playwright install chromium firefox
node prototipos/ux-002/generar.mjs
node prototipos/ux-002/verificar.mjs
```

El generador solo lee los datos, los contratos, las funciones de derivación y el fragmento local de UX-001. Regenera los 15 HTML y los formatea con Prettier. Las hojas de estilo, las fuentes y los SVG están versionados.

El verificador usa Chromium y Firefox con JavaScript desactivado a 320, 360, 768 y 1280 px en ambos temas. Comprueba textos, orden de palabras y glosas, análisis por teclado, navegación 1–5–1, cambio de tema, controles de al menos 44 × 44 px y desbordamiento horizontal. Guarda 24 PNG en Chromium y comprueba sus solicitudes de archivos locales. En una segunda pasada inyecta axe-core solo en el navegador de pruebas a 360 y 1280 px, con el hebreo cerrado y abierto. La auditoría automática no cubre toda la accesibilidad ni sustituye una prueba en Safari con VoiceOver.

Resultado local con Chromium 161 y Firefox 162. Pasaron las 48 combinaciones de motor, ancho, tema y diseño. Axe-core 4.14.1 no informó infracciones en las 24 vistas revisadas en Chromium. Se comparó además el texto del comentario con UX-001 ignorando espacios de maquetación. No se probó en un iPhone físico.
