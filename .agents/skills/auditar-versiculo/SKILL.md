---
name: auditar-versiculo
description: Auditoría final del comentario de un versículo ya redactado. Una sesión que no lo escribió comprueba cada afirmación contra su fuente, y un lector limpio marca lo que no se entiende a la primera. Úsala cuando pidan revisar, auditar o validar un versículo, o saber si está listo para que el propietario lo lea. Informa; no corrige ni aprueba.
---

# Auditar un versículo

Lee antes el [flujo editorial](../references/flujo-editorial.md) y la [guía editorial](../../../docs/guia-editorial.md). No escribiste el artículo y no lo corriges. El informe del redactor es una hipótesis: compruébalo todo.

Entregas `editorial/<OSIS>/auditoria-final.md`.

## 1. Máquina

```bash
npm run validar
npx prettier --check <los archivos del versículo>
node .agents/skills/references/scripts/lectura.ts Gen.1.6 --medidas
```

Que pase no significa que el artículo sea bueno. Solo dice que los datos cumplen el contrato. Comprueba también que todo sigue en `borrador` y que los campos de revisión y verificación están en `null`.

## 2. Cada afirmación contra su fuente

Recorre el YAML de arriba abajo, con sus glosas y su léxico si son nuevos. **Abre siempre la fuente** en las afirmaciones interpretativas, en las de gramática y en las que llevan un número o un absoluto. Las demás se comparan con el extracto ya auditado del brief. Para cada afirmación con fuentes:

1. Abre la fuente en el localizador ([cómo llegar](../references/fuentes-habituales.md)). ¿Sostiene la frase tal como quedó escrita, no como la decía el brief?
2. ¿Cada nombre de `atribucion` y del texto dice eso, y no lo contrario?
3. ¿El redactor añadió algo que no está en la fuente: un motivo, un «siempre», un «solo», un número?

Para las que solo tienen `refs`, abre los pasajes en español. Si la frase interpreta y no solo cuenta, le falta un autor. Para el hebreo y los recuentos, ejecuta `hebreo.ts` y compara cada término gramatical con su tabla.

Un dato inventado pesa más que diez omisiones. Si el error viene del brief, dilo: hay que corregir los dos.

## 3. El conjunto

- **Neutralidad:** ¿el artículo empuja hacia una lectura por el orden, el verbo o el espacio?
- **Guía:** ¿usa algún verbo o fórmula que la guía evita? ¿Presenta a cada autor la primera vez?
- **Cuadro:** ¿se entiende sin leer el artículo? ¿Cada autor está en la lectura que sigue y en ninguna que rechaza? ¿Falta alguien de «Otras lecturas»?
- **Por qué tu Biblia dice eso:** abre cada Biblia en su página. ¿Dice eso ahí? ¿La explicación repite lo que ya dice otra sección o deja ver una traducción preferida?
- **Escaneo:** lee solo los subtítulos. ¿Se entiende de qué va?
- **Promesas:** ¿el título y la descripción se cumplen? Si dice «cuatro lecturas», ¿son cuatro?
- **Restos del brief:** instrucciones, números de extracto o frases que le hablan al redactor.
- **Referencias cruzadas:** ¿cada nota es cierta?

## 4. Lector limpio

Tú ya sabes lo que el artículo quiso decir, así que no puedes hacer esta prueba. La hace un subagente o una sesión nueva que solo recibe dos cosas: el texto de `lectura.ts Gen.1.6` y este encargo.

> Lees este artículo en el celular. No sabes de Biblia, de hebreo ni de este sitio. Léelo de arriba abajo una sola vez, sin saltarte nada. No abras otros archivos ni busques en internet. Marca cada frase que no entiendas a la primera: le falta algo, no sabes a qué se refiere, nombra a alguien o algo que nadie presentó, o se puede entender de dos formas. No juzgues los datos ni la fe. Devuelve una tabla: nivel (obligatoria si no supiste qué significa, opcional si tuviste que releer), frase tal cual, qué entendiste, propuesta con el mismo dato. Puede no haber ninguna. Al final, di en dos frases de qué trata el versículo.

Con un lector basta: en la prueba, dos lectores marcaron casi lo mismo. Decide tú sobre su lista. Una obligatoria solo se descarta con un motivo escrito. Si sus dos frases finales no coinciden con «En pocas palabras», es un hallazgo obligatorio.

## 5. Informe

```markdown
# Auditoría final · Génesis 1:6
**Veredicto:** listo para que lo lea el propietario | se corrige antes
**Afirmaciones:** 40 comprobadas, 2 con error, 0 sin comprobar
**Lector limpio:** 3 obligatorias, 4 opcionales

## Obligatorio
1. otrasLecturas.4: qué dice, qué dice la fuente, texto propuesto (55 palabras como máximo).

## Opcional
## Bien, no tocar
## Cómo se leyó
Pasaje entero, cita literal o extracto del brief, fuente por fuente.

## Para el propietario
Qué se lee primero, qué fuentes nuevas faltan por verificar y qué decisión le toca.
```

- **Obligatorio:** es falso, cambia lo que dice un autor, ninguna fuente lo sostiene o el lector no supo qué significa. **Opcional:** solo pierde precisión o hubo que releer.
- Las secciones se cuentan desde 0: `otrasLecturas.0` es la primera. Las palabras se nombran con su `idOrigen`.
- «Afirmaciones» cuenta los textos del YAML, uno por `texto`. Lo que no se abrió se declara.
- Con algo obligatorio pendiente o sin lector limpio, no puede estar «listo».
- Después de corregir, revisa solo lo cambiado. Un lector limpio nuevo lee esas frases con la anterior y la siguiente.
- El propietario lee el artículo y decide. Ni este informe ni su silencio son una aprobación.
