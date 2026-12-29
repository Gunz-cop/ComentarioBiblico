# SDD-002: panel privado y contador propio

| Campo | Valor |
|---|---|
| Decisión | [DEC-027](../decisiones/registro.md#dec-027) |
| Estado | Diseño aprobado por el propietario. Esta especificación espera su revisión. No autoriza a crear recursos, implementar ni desplegar. |
| Relación con SDD-001 | Es la única excepción a «sin base de datos ni Worker con código» ([§7.1](SDD-001-arquitectura-mvp.md#71-cloudflare-workers-static-assets-dec-011) y [§12](SDD-001-arquitectura-mvp.md#12-fuera-de-alcance)). El sitio sigue estático. |

## 1. Qué es

Un panel privado para saber si el sitio crece, qué artículos se leen, si la gente vuelve y qué leen las IA. Todo sale de un contador propio. No se usa ninguna estadística de Cloudflare.

**Dentro:** contador, panel, lecturas de la copia para IA, página de privacidad y, más adelante, datos de Search Console.

**Fuera:** anuncios e ingresos, mensajes, asistente, perfiles de lectores, tiempo de lectura y acceso de terceros a los datos.

## 2. Piezas

| Pieza | Dónde | Qué hace |
|---|---|---|
| Sitio | Worker solo con assets, sin cambios | Sirve las páginas |
| Aviso | Archivo pequeño del sitio | Avisa de cada página vista y de cada artículo terminado |
| Contador | Worker aparte, carpeta `panel/`, con su propio `package.json` | Atiende `/api/visita`, `/agentes/*` y `/llms.txt` del dominio principal |
| Panel | El mismo Worker, en `panel.versiculointerlineal.com` | Muestra los datos detrás de Cloudflare Access |
| Datos | Una base D1 propia | Guarda lo de §4 |

- Las tres rutas del contador son rutas de Worker delante del sitio. Ninguna página HTML pasa por él.
- El panel solo responde en su dominio y comprueba el token de Access en cada petición. En el dominio principal, cualquier otra ruta que le llegue se entrega al sitio sin tocarla.
- `workers_dev` y `preview_urls` quedan apagados. El panel lleva `noindex` y no aparece en el sitemap, en `robots.txt` ni en enlaces del sitio.
- Las dependencias del panel no entran en el `package.json` del sitio.

## 3. Reglas que no se rompen

1. **P-1.** El lector nunca nota el contador. Si falla, la página se lee igual y la copia para IA se sirve igual.
2. **P-2.** Nunca se guarda la IP de un lector ni su User-Agent, tampoco como hash. Se usan durante la petición y se descartan.
3. **P-3.** Ningún lector recibe un identificador.
4. **P-4.** Un dato que falta se muestra como «No disponible», nunca como 0. Un 0 significa que se contó y no hubo nada.
5. **P-5.** No se publican cifras de audiencia en el repositorio, los PR ni las capturas. Las pruebas usan datos inventados y lo dicen.
6. **P-6.** Los datos no se comparten ni se cruzan con otro sitio.

## 4. Qué se guarda y por cuánto tiempo

El día es el de Costa Rica (UTC−6). La semana va de lunes a domingo.

| Dato | Contenido | Se borra |
|---|---|---|
| Detalle de cada vista | Hora, ruta, página anterior si es del sitio, procedencia (tipo y dominio, sin la dirección completa), país, tipo de aparato, navegador, si llegó desde fuera y las marcas de persona de §5 | A los 13 meses |
| Personas | Por día, semana y mes: total y nuevas | A los 25 meses |
| Vistas por día | Totales por ruta, procedencia, país, aparato y navegador | No se borra |
| Artículos terminados | Cuántos por día y ruta | No se borra |
| Pasos entre páginas | Cuántos por día, de qué página a cuál | No se borra |
| Lecturas de IA | Cuántas por día, ruta y nombre de la IA | No se borra |
| Artículos | Ruta, cita, título y primera vez que se vio en línea | No se borra |
| Exclusiones | Los aparatos y las IP que añade el propietario, y cuántas vistas suyas se excluyen al día | Cuando las quite |

Una tarea diaria calcula los totales de los días completos y aplica los borrados. Puede repetirse sin duplicar nada y recupera los días que falten mientras exista el detalle.

**Definiciones**

| Término | Significa |
|---|---|
| Vista | Una página abierta por un lector con JavaScript. Se quitan las del propietario y los bots que se pueden reconocer |
| Llegada | Vista cuya página anterior no es del sitio |
| Persona | Primera vista de un navegador en el periodo. No es un individuo comprobado |
| Vuelven | Personas menos nuevas |
| Llegaron al final | Artículos terminados entre vistas del artículo. El final es el del comentario, antes de las fuentes |
| Siguieron | Pasos a otra página por cada 100 vistas. Quien abre dos enlaces suma dos |

Las personas solo existen por día, semana y mes naturales. No se pueden sumar días para sacar «personas en 30 días».

## 5. Cookie

| Regla | Detalle |
|---|---|
| Contenido | Mes de la primera visita y día de la última. Nada más |
| Quién la escribe | El servidor, en la respuesta de `/api/visita`. `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/visita` |
| Duración | Vence 13 meses después del día 1 del mes de la primera visita. Cada respuesta calcula lo que falta desde ese mes, así que volver no la alarga |
| Al vencer | La persona cuenta como nueva una vez |
| Qué se obtiene | Si es su primera vista del día, de la semana o del mes, y si es nueva. Las fechas de la cookie no se guardan |
| Valor imposible o futuro | Se trata como si no hubiera cookie |
| Señal GPC del navegador | Se cuenta la vista, sin cookie ni persona |
| Cookies bloqueadas | Una vista sin cookie que viene de otra página del sitio no suma persona. Una llegada sí, y puede contar de más |

No hay aviso al entrar. La [guía de la AEPD](https://www.aepd.es/guias/guia-cookies-analiticas-externas.pdf) exime la medición propia que solo produce estadísticas anónimas y se explica al lector. Pone como ejemplo 13 meses de cookie sin prórroga y 25 de datos. Ese criterio no vale para toda Europa y esto no es asesoría legal. Con anuncios u otro uso de los datos, esta sección se decide de nuevo.

**Página de privacidad.** Es obligatoria antes del lanzamiento y se enlaza en el pie. Dice qué se guarda, para qué, cuánto dura, qué contiene la cookie, cómo rechazarla y cómo escribir al responsable. El propietario aprueba el texto.

## 6. Copia para IA bajo `/agentes/`

Hoy cada Markdown está en la carpeta de su artículo. Una ruta de Worker no admite un comodín en medio, así que el contador no podría atender solo esos archivos.

| | Dirección |
|---|---|
| Antes | `/antiguo-testamento/genesis/…/index.md` |
| Después | `/agentes/antiguo-testamento/genesis/…/index.md` |

- Se hace en un **PR propio, antes del lanzamiento**. Hasta que se fusione, vale lo que dice [SDD-001 §3.13](SDD-001-arquitectura-mvp.md#313-ct-13--llmstxt).
- Cambia la dirección y nada más: el contenido, el índice en `/agentes/v1/indice.json` y las reglas de publicación siguen igual.
- Actualiza el `rel="alternate"` del HTML, el campo `markdown` del índice, `llms.txt`, las pruebas, SDD-001 §3.13 y `docs/seo.md`.
- No hacen falta redirecciones, porque el sitio no se ha publicado.
- **Ventaja para F5:** `_headers` admite 100 reglas y una por artículo casi las agota. Conservar la ruta del artículo dentro de la nueva permite probar una sola regla, `/agentes/*index.md`, con la canónica formada por `:splat`. F5 comprueba las cabeceras servidas.

**Qué se cuenta:** cada lectura correcta de un Markdown, del índice o de `llms.txt`, con el nombre que declara el programa. Los buscadores y lo desconocido van aparte. Es un mínimo: una IA que lee la página normal no se ve, y un nombre se puede falsear.

## 7. Pantallas

Pensadas primero para el iPhone.

| Pantalla | Muestra |
|---|---|
| **Escritorio** | Hoy, ayer, semana y mes, con comparaciones justas: hoy contra ayer a la misma hora y ayer contra el mismo día de la semana anterior. Debajo, «Te toca a ti» |
| **Visitas** | Fechas, vistas por día con número en cada barra y media de 7 días, personas, procedencia, países, aparato, navegador, búsqueda, CSV y «¿Qué día conviene publicar?» |
| **Artículos** | Todos los publicados, también los que tienen cero. Al tocar uno: vistas, llegaron al final, siguieron y a dónde, procedencia, países y lecturas de IA |
| **Ajustes** | No contar este navegador, no contar esta conexión y cuántas vistas propias se excluyeron hoy |

- «Desde una IA» es una procedencia propia, separada de buscadores y otros sitios.
- La marca que excluye los aparatos del propietario va firmada, se puede revocar y vale en el dominio principal y en el del panel.
- «Te toca a ti» empieza con los artículos sin lecturas y los fallos del contador. Los borradores por leer y las fuentes por verificar entran en la fase 4.

### ¿Qué día conviene publicar?

Resta dos datos: el mejor día de la semana menos lo que tarda Google en mostrar un artículo nuevo.

- **Mejor día:** cada día se divide entre el promedio de su propia semana y se toma la mediana. Solo cuentan las llegadas y las semanas completas.
- **Tardanza de Google:** el tiempo en que aparecieron 3 de cada 4 artículos nuevos.

| Dice | Cuándo |
|---|---|
| «Todavía no se sabe», y qué falta | Menos de 8 semanas completas, menos de 20 llegadas al día, o menos de 10 artículos publicados después del lanzamiento en 4 fechas distintas |
| «Da igual» | El mejor día supera a uno normal en menos de 15 %, o no quedó entre los dos primeros en al menos la mitad de las semanas |
| «Publica con margen, el día da igual» | Hay más de 3 días entre los artículos rápidos (1 de cada 4) y los lentos (3 de cada 4) |
| Un día | Se cumple todo lo demás |

Google no da la fecha exacta de indexación. Se le pregunta a Search Console una vez al día por cada artículo nuevo, y ese dato no se recupera hacia atrás. Para los anteriores se usa su primera aparición en búsquedas, marcada como aproximada. Los artículos que salen el mismo día cuentan como una sola fecha.

## 8. Si algo falla

| Falla | Qué pasa |
|---|---|
| El aviso no llega o el contador da error | La página se lee igual. Esa vista se pierde y no se reintenta |
| La base no responde | `/api/visita` contesta 204 y registra el fallo sin datos del lector |
| El contador falla al atender la copia para IA | Primero se pide el archivo al sitio y después se cuenta, sin que la respuesta espere. Ante una excepción, la petición pasa al sitio |
| El Worker supera su límite de CPU o memoria | Lo anterior no lo cubre. Por eso el código de esas rutas es mínimo |
| La tarea diaria falla | El panel muestra «No disponible» en los días sin calcular y la siguiente ejecución los recupera |
| Access falla o está mal configurado | El panel se cierra. Nunca se abre sin comprobar el token |
| Hay que apagarlo | Se quitan las rutas del contador. El sitio sigue sin volver a desplegarse |

## 9. Fases

| Fase | Entrega | Cuándo |
|---|---|---|
| **1. Copia para IA** | §6 | PR propio, antes del lanzamiento. No depende de Cloudflare |
| **2. Contador** | Worker, base, aviso, cookie, exclusiones, tarea diaria y página de privacidad | Con F5 |
| **3. Pantallas** | Las cuatro de §7, con la tarjeta del día en «Todavía no se sabe» | Con F5, después de la 2 |
| **4. Avance editorial** | Borradores y fuentes en «Te toca a ti». Falta decidir de dónde lee el panel ese avance | Primer mes |
| **5. Google** | Search Console y la tarjeta del día completa | Segundo mes |

Cada fase va en su PR. Fusionar, crear el Worker, la base y Access, y desplegar piden cada uno su propio sí del propietario.

**Antes de crear recursos:** confirmar que el dominio está en la cuenta con Workers Paid.

## 10. Criterios de aceptación

**Sitio**

1. **P-CA1.** El Worker del sitio sigue sin `main` ni `run_worker_first`, y `package.json` del sitio no gana dependencias.
2. **P-CA2.** El aviso solo sale con `SITIO_MODO=produccion` y nunca en la 404. No añade scripts en línea.
3. **P-CA3.** Con JavaScript apagado, o con `/api/visita` caído, las páginas y sus pruebas E2E funcionan igual.
4. **P-CA4.** Tras la fase 1 no queda ningún Markdown fuera de `/agentes/`, y el HTML, el índice y `llms.txt` apuntan a archivos que existen.

**Contador**

5. **P-CA5.** Las pruebas revisan todas las columnas de la base: no hay IP, User-Agent, fechas de la cookie ni identificador. La única excepción son las exclusiones del propietario.
6. **P-CA6.** Con reloj simulado: la cookie no pasa de 13 meses aunque se vuelva a diario, y al vencer cuenta una persona nueva.
7. **P-CA7.** La primera vista del día, de la semana y del mes se marcan bien en los cambios de día, lunes y día 1, en hora de Costa Rica.
8. **P-CA8.** Con cookies bloqueadas, leer cinco páginas seguidas suma como mucho una persona.
9. **P-CA9.** Los borrados de 13 y 25 meses ocurren, y los totales de vistas quedan iguales.
10. **P-CA10.** Repetir la tarea diaria no cambia ningún total.
11. **P-CA11.** Con la base caída, la copia para IA responde con el mismo contenido y las mismas cabeceras que sin el contador.
12. **P-CA12.** Se rechazan los avisos de otro origen, con otro formato, de rutas que no existen o por encima del límite de peticiones.

**Panel**

13. **P-CA13.** Sin token válido de Access no se ve ni se cambia nada, tampoco desde el dominio principal.
14. **P-CA14.** Las cuatro pantallas funcionan a 360 px, sin desplazamiento horizontal, con teclado y sin errores graves de axe.
15. **P-CA15.** Los artículos con cero lecturas aparecen en la lista. Un día sin calcular dice «No disponible».
16. **P-CA16.** La tarjeta del día tiene una prueba para cada una de sus respuestas y para cada mínimo.

**Antes del lanzamiento, a mano**

17. **P-CA17.** El iPhone del propietario no suma y otro teléfono sí.
18. **P-CA18.** En Safari del iPhone se conservan la cookie del lector y la marca del propietario.
19. **P-CA19.** La política de referencia del sitio deja ver la página anterior dentro del sitio.
20. **P-CA20.** La página de privacidad está publicada y aprobada.

## 11. Referencias

- Cloudflare: [rutas](https://developers.cloudflare.com/workers/configuration/routing/routes/), [un Worker delante de otro](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [`passThroughOnException`](https://developers.cloudflare.com/workers/runtime-apis/context/) y [`_headers`](https://developers.cloudflare.com/workers/static-assets/headers/).
- Google: [inspección de URL](https://developers.google.com/webmaster-tools/v1/urlInspection.index/UrlInspectionResult) y [sus límites](https://developers.google.com/webmaster-tools/limits).
