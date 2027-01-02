# Operación del sitio estático · F5a

[INFRA-001](https://github.com/Gunz-cop/ComentarioBiblico/issues/9) sigue abierto. F5a se limita a archivos y pruebas locales. El inventario para F5b y el lanzamiento es una propuesta para Gonzalo. No autoriza altas, publicaciones ni avisos.

## Comprobación local

Con Node de `.nvmrc`, ejecutar `npm ci` y `npx playwright install --with-deps chromium`. Mantener el mismo `SITIO_MODO` al compilar y probar. `npm run test:infra` sirve el `dist/` ya generado mediante Wrangler local en 127.0.0.1:8788, sin recarga en vivo que inyecte código. Comprueba también la 307, la 404, la CSP y el tema. CI lo ejecuta dentro de `e2e` en modo `test`.

- `preview` se inicia a mano sobre una rama interna distinta de main. Solo compila y prueba. No exporta los borradores como artefacto, no recibe secretos y no publica. Astro mueve el `noindex` al bloque global de **dist/_headers** antes de calcular la huella. También se aplica a recursos, redirecciones y errores. La copia de producción conserva las tres reglas específicas de `public/_headers`.
- `deploy` se inicia a mano en main. Compila una vez en `produccion`, verifica Inicio, modo, esquema, SHA y huella, ejecuta las pruebas de SEO y de navegador sobre esos archivos y guarda el artefacto. El trabajo con entorno `production` queda inhabilitado por `if: false`. Al habilitarlo, descargaría ese artefacto, volvería a verificarlo y exigiría que el GET público de `/build.json` coincida íntegramente, sin redirección. Un fallo o 10 s sin respuesta detienen el flujo antes de SDI. Solo está escrito el ensayo en seco. Antes de activar, exigir los seis checks del SHA vigente de main y descartar ejecuciones obsoletas al aprobar.
- `wrangler@4.177.0` fija el servidor de Static Assets y la CLI de despliegue a la misma versión estable probada con Node 24. `sdi-cli@0.1.0` fija el contrato de [SDI](https://github.com/Gunz-cop/SDI) de CT-17. Ambos son de desarrollo. Los nuevos postinstall de workerd y esbuild preparan y comprueban sus binarios por plataforma, con descarga alternativa si falta el paquete opcional. No requieren secretos ni permisos de despliegue.
- Sin URL publicada que haya cambiado, se omite `_redirects` (RF-012). La barra final la resuelve Static Assets. HSTS queda pendiente hasta tener HTTPS en línea.

### Repetir el ensayo de lanzamiento

Desde la raíz en Bash, con las dependencias instaladas. La simulación usa únicamente la copia de pruebas de Génesis 1:1–5. Las revisiones ficticias no salen de ella.

```bash
(
  set -eu
  copia=$(mktemp -d .dist-verificacion-XXXXXX)
  trap 'rm -rf -- "$copia"' EXIT
  node --input-type=module - "$copia" <<'JS'
import { copiarSitio } from "./tests/fixtures/copiar-sitio.ts";
import { prepararLanzamiento } from "./tests/fixtures/lanzamiento.ts";
await copiarSitio(process.argv[2]);
await prepararLanzamiento(process.argv[2], "publicado");
JS
  cp sdi.config.mjs "$copia/"
  (
    cd "$copia"
    SITIO_MODO=produccion SITIO_URL=https://versiculointerlineal.com npm run build
    GITHUB_SHA=$(git rev-parse HEAD) node scripts/verificar/produccion.ts
    env -u SDI_STATE_PATH -u INDEXNOW_KEY node ../node_modules/sdi-cli/dist/cli.js run --dry-run
  )
)
```

Se esperan 12 nuevas, sin estado previo. El aviso de que falta el baseline es correcto. El informe queda en `.sdi/report.json` hasta eliminar la copia. No se escanea HTML fuera de `sitemap-0.xml`.

## Inventario propuesto, sin crear

| Recurso | Alcance mínimo y responsable |
|---|---|
| Zona activa de versiculointerlineal.com y dominio personalizado del Worker de producción | Gonzalo vincula el dominio y verifica DNS y TLS en el panel. Para el alta, edición de Workers Scripts en la cuenta y Workers Routes en esa zona. La delegación DNS corresponde al titular. Sin permisos de zona en CI. |
| Worker estático versiculo-interlineal | Solo assets, sin rutas gestionadas desde el repositorio, workers.dev ni URL de versión. Token de despliegue limitado a esa cuenta con Account → Workers Scripts → Edit. Este permiso puede afectar a otros Workers de la cuenta. Sin DNS, Access, D1 ni gestión de tokens. |
| Vista previa aislada, propuesta para F5b | Otro Worker estático, versiculo-interlineal-preview, y host preview.versiculointerlineal.com con los mismos permisos de alta. Una vista simultánea, serializada y retirada al cerrar el PR. Sin URL pública alternativa. Token separado con Workers Scripts Edit, también limitado a la cuenta. No delegar un token de cuenta al código del PR. |
| Cloudflare Access | Gonzalo configura primero una aplicación self-hosted para todo el host de preview y política Allow solo para los revisores identificados, denegación predeterminada. Access: Apps and Policies Edit en la cuenta. Usar el proveedor de identidad existente o código de un solo uso. Comprobar rechazo anónimo antes de subir borradores. |
| GitHub, entorno production | Administrador del repositorio. Solo main protegida, revisor obligatorio Gonzalo y permitir que apruebe su propia ejecución. Verificar disponibilidad en el plan. Variable CLOUDFLARE_ACCOUNT_ID y secretos CLOUDFLARE_API_TOKEN, CLOUDFLARE_PREVIEW_TOKEN e INDEXNOW_KEY, solo en el entorno y cada uno en su paso. |
| GitHub, protección de main y publicación de preview | Exigir calidad, datos, unit, build, dist y e2e. Para publicar previews en F5b, un flujo de confianza desde main debe verificar repositorio, PR abierto y SHA con pull-requests: read, descargar con actions: read si cruza ejecuciones y tratar los archivos como datos. Sin ejecutar código del PR con credenciales. |
| GitHub, rama huérfana propuesta sdi-state | Solo state.json. Excluir de disparadores y prohibir borrado y force push. Solo el futuro trabajo de persistencia necesita contents: write. GITHUB_TOKEN no se limita a una rama mediante permissions, por lo que hay que proteger las demás referencias. Los trabajos actuales usan contents: read. |
| Lanzamiento, clave IndexNow y archivo de verificación | Gonzalo genera una clave por sitio y reserva su uso al paso SDI. Servir el archivo UTF-8 de verificación en la raíz según IndexNow, sin registrarlo en Git, logs ni informes. Verificar su disponibilidad antes de avisar. Definir en F5b cómo servirlo sin modificar el artefacto probado. |

## Lanzamiento y fallos

Tras la confirmación pública y autorización de Gonzalo, ejecutar una sola vez `baseline --confirm` sobre el artefacto. Registra las direcciones sin avisar a nadie. Gonzalo elige entre un `run --force` posterior para el primer aviso a Bing vía IndexNow o dejar el descubrimiento inicial al sitemap. Después, `run` normal para los cambios. Google Search Console tiene su propio trámite (SDD-001 §7.4).

Serializar despliegue, confirmación y estado con el mismo grupo sin cancelar la ejecución en curso. Leer la última revisión de la rama y comprobar el archivo local `.sdi/state.json`. Si falta después del alta, parar. Guardar solo al terminar con éxito, con el SHA del despliegue en el mensaje y push sin forzar. Ante fallo parcial o conflicto, conservar el último estado confirmado, revisar el informe sin claves, volver a leer la rama y comprobar qué versión está en línea antes de reintentar. Puede repetirse un aviso ya aceptado. Quedan por acordar la retención de informes y los reintentos.

### Vuelta atrás propuesta para ensayar en F5b

1. Detener nuevas publicaciones y avisos. Anotar la versión activa, la anterior y sus manifiestos. Con autorización de Gonzalo, en Workers & Pages → versiculo-interlineal → Deployments elegir la versión anterior y **Rollback** al 100 %. No recompilar.
2. Comparar el GET de `/build.json` con el manifiesto anterior, comprobar Inicio, artículo y 404. Si falla, mantener SDI detenido. Revertir después el cambio en main por PR para evitar reintroducirlo.
3. Cloudflare no revierte la rama de Git ni retira avisos enviados. Si SDI aún no avanzó, conservar su estado. Si avanzó, comparar el último estado exitoso con el artefacto restaurado en seco. Con autorización, ejecutar el ciclo normal sobre la versión restaurada confirmada y persistir solo al tener éxito. No rebobinar la rama ni repetir el baseline, pues se ocultarían cambios o bajas. Si falta el artefacto o hay dudas sobre avisos parciales, detenerse para conciliación.
