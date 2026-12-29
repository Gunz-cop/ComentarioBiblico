---
name: auditar-brief-versiculo
description: Audita el brief de un versículo antes de que nadie redacte. Abre cada fuente, comprueba cada extracto y su localizador, revisa el equilibrio de lecturas y prepara la hoja con la que el propietario verifica las fuentes nuevas. Úsala cuando pidan revisar o validar un brief editorial. Evalúa e informa; no corrige el brief.
---

# Auditar el brief de un versículo

Lee antes el [flujo editorial](../references/flujo-editorial.md). Eres un revisor externo: no escribiste el brief ni lo corriges. Un error aquí pasa al artículo y a los versículos siguientes.

Entregas dos archivos en `editorial/<OSIS>/`: `auditoria-brief.md` y, si hay fuentes nuevas, `fuentes-nuevas.md`.

## 1. Lo que se comprueba con un comando

- Vuelve a ejecutar `hebreo.ts` y compara transliteración, análisis y recuentos.
- Cuenta los caracteres del título y de la descripción. Mira que ningún otro archivo de `content/fichas/` use el mismo título, descripción o final.
- Comprueba que cada `id` de fuente existe en `data/fuentes/` o figura como nueva.

## 2. Abrir cada fuente

Este es el paso que más errores encuentra. **Que el enlace abra no es verificar.** Para cada fila de «Extractos»:

1. ¿El pasaje dice eso, sin matices perdidos?
2. ¿El localizador lleva ahí?
3. ¿Autor, obra, edición y año coinciden con el registro?
4. ¿La idea es de ese autor, o el autor la cuenta para rechazarla?
5. ¿El brief declara bien cómo se leyó?

[Fuentes habituales](../references/fuentes-habituales.md) dice cómo llegar a cada texto y cómo leerlo sin gastar de más. Un resumen automático no prueba nada; una cita literal, sí, y se anota.

Cada extracto queda en uno de tres estados: **comprobado**, **corregible** (existe, pero falta un matiz, un localizador o se atribuye mal) o **no comprobado** (no se pudo abrir, y no se puede usar).

## 3. Leer el conjunto

- **Quién dice qué, y por qué:** en «Lecturas», para cada autor, ¿esa es su lectura y esa es su razón? Aquí aparecen los errores que no se ven fila por fila.
- **Neutralidad:** ¿alguna lectura aparece peor defendida, o hay una que el brief trata como la correcta? ¿Falta alguna? Mira qué otras fuentes de `data/fuentes/` comentan este versículo.
- **Lo que un autor dijo en otra obra:** si se sabe que se matizó, el brief limita la afirmación a la obra citada.
- **Preguntas:** ¿son búsquedas reales? Repite dos o tres en Ubersuggest, sin `refresh`. ¿El extracto que se les asigna las responde?
- **Formas hebreas:** si el brief compara dos palabras o les pone nombre gramatical, míralo en la tabla.
- **Autores nuevos:** ¿están en [presentaciones](../references/presentaciones.md)? Si no, el brief propone la línea.
- **Repetición:** ¿el versículo vecino ya lo explica?
- **Referencias cruzadas:** abre cada pasaje en español. ¿La nota es cierta y el número de versículo es el de la Biblia en español?
- **Por qué tu Biblia dice eso:** abre cada Biblia en su página. ¿Dice esa palabra en ese versículo? ¿Nombre y año son los de esa edición? ¿La expresión pasa de 6 palabras? ¿El hebreo explica la diferencia sin decir cuál acierta?
- **Cuadro:** ¿cada autor sigue de verdad esa lectura y su tradición es la de la tabla? Si no encaja en una sola, pasa al propietario.
- **Fuentes nuevas:** ¿alguna registrada serviría igual? Si sirve, la nueva sobra.

## 4. Hoja para el propietario

Una ficha por fuente nueva, con la [plantilla](plantilla-fuente-nueva.md). Tiene que poder decidir en menos de un minuto, sin leer el brief. Tú describes lo que viste. No escribas que está verificada: eso lo dice él.

## 5. Informe

```markdown
# Auditoría del brief · Génesis 1:6
**Veredicto:** se puede redactar | se corrige antes
**Extractos:** 24 comprobados, 1 corregible, 1 no comprobado

## Obligatorio
1. E7 (skinner-1910): qué dice el brief, qué dice la fuente, qué hay que poner.

## Opcional
## Comprobado y bien
Lo que no debe tocarse al corregir.
```

- **Obligatorio:** dato, cita, autor, razón o localizador equivocado; fuente no comprobada; afirmación o pregunta sin extracto que la sostenga; lectura importante ausente; sesgo.
- Cada hallazgo trae la prueba y la instrucción exacta para corregir. Si hay algo obligatorio, corrige otra sesión y tú, u otro auditor, revisas solo lo cambiado.
