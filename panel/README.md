# Contador y panel privado

Implementa las fases 2 y 3 de [SDD-002](../docs/sdd/SDD-002-panel.md). El sitio se compila y se sirve por separado.

Desde esta carpeta, con la versión de Node de la raíz, ejecutar `npm ci`, `npm run check`, `npm test` y `npm run migrate`. La migración solo toca D1 local. Las pruebas usan datos ficticios, claves efímeras y reloj simulado. La de integración usa los bindings locales de Wrangler en memoria y simula el sitemap. No requiere credenciales. `npm run dev` inicia el Worker local. Una petición directa a localhost no es una visita válida porque se verifica el dominio HTTPS.

## Dependencias

- `isbot` 5.2.11 reconoce rastreadores por su agente durante la petición.
- `jose` 6.1.3 verifica los JWT de Access con las claves públicas del emisor y firma las marcas del propietario.
- `@cloudflare/workers-types` 5.20261217.1 tipa los eventos y bindings de Workers.
- `typescript` 6.0.3 comprueba el Worker en modo estricto.
- `wrangler` 4.177.0 proporciona el entorno de pruebas, D1 y las migraciones locales.

Las tres últimas son de desarrollo. Las pruebas se ejecutan con Node y SQLite. El formato y el lint los comprueba la raíz, que excluye este proyecto de Astro Check.

## Operación prevista

Antes de crear recursos, confirmar Workers Paid y obtener las autorizaciones de SDD-002 §9. La configuración contiene ejemplos. Sustituir el dominio, la fecha de inicio en Costa Rica (`DESDE`), el nombre del Worker, el binding D1, el emisor HTTPS y la audiencia de la aplicación de Access. Configurar `FIRMA` como secreto aleatorio de al menos 32 bytes. No incluirlo en Git.

- Worker del contador en las tres rutas del dominio principal de §2, delante del dominio personalizado del sitio. El dominio del panel debe tener Access restringido al propietario. Mantener apagados los subdominios de desarrollo, las vistas previas y los registros de peticiones.
- El aviso acepta JSON de hasta 1024 bytes. El sitemap valida las rutas y el índice valida los finales incluso durante la primera hora. El límite de ejemplo es compartido por red (ASN) y ruta, 120 avisos por minuto en cada ubicación. Puede descartar visitas legítimas de redes grandes. No usa una clave por lector.
- En el dominio del panel, POST a `/exclusiones?tipo=aparato` o `/exclusiones?tipo=conexion` excluye el navegador o la conexión actual. DELETE en la misma dirección revoca la exclusión y sus totales. Se exige origen propio y JWT de Access. Solo se guarda la clave aleatoria del aparato del propietario o el HMAC de su conexión. La comparación se hace en memoria. La marca del propietario dura un año y se comprueba contra D1 en cada aviso.
- Cada hora en punto se actualizan títulos y citas sin sobrescribir la primera aparición. A las 00:15 de Costa Rica se cierran días completos, incluidas semanas y meses terminados, antes de purgar. Cada día se escribe en una transacción. La ausencia de la fila de total distingue un día pendiente de uno con cero visitas. Los finales y las lecturas de programas se incrementan directamente, sin enlazarlos a visitas.
- Para apagar el contador se pueden retirar las tres rutas. No hace falta volver a compilar el sitio.

La ficha y el texto de Privacidad siguen en borrador. Confirmar el buzón y marcar `buzonComprobado` antes de la revisión humana, ya que el campo forma parte de la huella editorial.

## Pantallas

El Worker sirve Escritorio (`/`), Visitas (`/visitas`), Artículos y ficha (`/articulos`) y Ajustes (`/ajustes`). La misma verificación de Access protege `/panel.css`, `/panel.js`, `/visitas.csv` y la consulta GET de `/exclusiones`. No configurar Static Assets. La cookie Strict se consulta desde Ajustes después de la navegación. Los cambios usan fetch del mismo origen.

Para las pruebas de navegador, instalar también las dependencias de la raíz con `npm ci` y ejecutar allí `npx playwright install --with-deps chromium webkit`. Desde `panel/`, ejecutar `npm run test:navegador`. Reutilizan Playwright y axe de la raíz. La prueba adicional de WebKit verifica el origen de los cambios en Ajustes. Cada prueba de pantalla firma su JWT en memoria, usa datos inventados y escribe las cuatro combinaciones de tamaño y tema en `panel/test-results/capturas/`. El rótulo se añade solo desde la prueba.

Las comparaciones de semana y mes llegan a la misma hora del periodo anterior. Si al mes anterior le falta ese día, la comparación queda sin dato. La media exige siete cierres consecutivos. La función de publicación recibe fechas locales de publicación y demoras de Google en días. Usa el primer plazo que alcanza cada cuartil y redondea hacia arriba para elegir el día. En fase 3 se llama sin datos de Google.
