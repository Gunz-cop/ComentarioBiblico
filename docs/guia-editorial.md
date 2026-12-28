# Guía editorial de los artículos

**Estado:** propuesta, pendiente de aprobación del propietario. Responde a [RE-040](requisitos.md#85-estilo). Modelo de estilo elegido por el propietario: el comentario de Génesis 1:1.

**Principio:** el ser humano no lee, escanea. Cada subtítulo dice de qué trata su párrafo. Cada párrafo se entiende solo y a la primera.

## 1. Tono y persona

- Tercera persona. Sin «yo», «nosotros» ni «nuestro». Nunca aparecen datos personales del propietario.
- Frases cortas, palabras corrientes, voz activa. Una idea por afirmación.
- Neutral: el artículo explica qué dice el texto y quién lo lee de cada manera. No predica, no aplica a la vida del lector y no dice qué lectura es la correcta.
- Cada lectura se cuenta como la contaría quien la defiende, con su mejor razón. Si otro autor la discute, la objeción lleva su nombre.
- Verbos neutros para atribuir: lee, entiende, propone, responde, relaciona. Se evitan los que ya juzgan: demuestra, descubre, admite, pretende.
- Nombre concreto siempre. Prohibidas «algunos dicen», «se dice» y «hay quienes», salvo en el subtítulo de una pregunta, que repite lo que la gente busca.
- **Cada autor u obra se presenta la primera vez que sale**, con el texto de [presentaciones](../.agents/skills/references/presentaciones.md): «Rashi, rabino francés del siglo XI». Después basta el nombre. «Primera vez» es la primera en la página, de arriba abajo, también si es en «Lo más discutido».
- Lo que el texto no responde se dice así: «El versículo no lo aclara».

## 2. Cómo se citan los versículos

- En el texto, `[[ref:Gen.1.14]]`. La página escribe «Génesis 1:14».
- Se citan palabras o expresiones entre «». Nunca ocho palabras seguidas de la RV1909: el validador lo rechaza.
- Los números son los de la Biblia en español. OSHB usa la numeración hebrea, que cambia en muchos salmos y en otros pasajes: Salmos 19:2 en hebreo es Salmos 19:1 aquí. Se comprueba el pasaje antes de citarlo.

## 3. Cómo se escribe el hebreo

- Dentro de una frase, solo transliteración: `[[tr:rāqîaʿ]]`, copiada de `hebreo.ts`. Las letras hebreas las pone la página en «Palabra por palabra»; a mano solo van en localizadores, como `s. v. רָקִיעַ`.
- La primera vez, la palabra lleva al lado su significado. Si es la palabra clave del versículo, también cómo suena, siempre aproximado: «suena, más o menos, «rakía»».
- Los recuentos salen de `hebreo.ts` y se citan con la fuente `oshb` y el localizador «recuento propio del lema 7549».
- El nombre divino se escribe YHWH.

## 4. Gramática en palabras corrientes

Primero la explicación. El nombre técnico solo entra si ayuda, y nunca solo.

| Término | Cómo se explica |
|---|---|
| wayyiqtol | la forma con que el hebreo encadena las acciones de un relato |
| yusivo | una forma que expresa orden o deseo: «que haya» |
| participio | una forma que presenta la acción en curso: «separando» |
| Hifil | una forma en la que el sujeto causa la acción: «hacer que se separe» |
| imperfecto | el nombre de una forma hebrea; aclarar que no es el imperfecto del español |
| estado constructo | una palabra que se apoya en la siguiente: «medio de» |
| merismo | nombrar dos extremos para decir el conjunto |

## 5. Secciones y extensión

El orden de la página es fijo. Una sección sin nada propio que decir se omite.

| Sección | Qué contiene | Afirmaciones |
|---|---|---|
| `explicacion` | «En pocas palabras», «Qué papel cumple» y «Lo más discutido». Una cuarta solo si la traducción usa una palabra que hoy confunde | 3 o 4 |
| `preguntas` | Preguntas que la gente escribe de verdad. El subtítulo es la pregunta; la respuesta empieza por la respuesta | 3 a 5 |
| `palabras` | Las palabras que aportan algo, empezando por «Qué significa» | 1 o 2 por palabra |
| `notasLinguisticas` | Construcciones que cambian cómo se entiende la frase | 3 a 6 |
| `contexto` | El capítulo, otros libros, el mundo antiguo | 4 a 7 |
| `sucesos` | «Qué ocurre» y «Qué viene después» | 2 o 3 |
| `profecia` | Si no hay profecía, se dice. Después, qué textos posteriores lo recuerdan | 2 o 3 |
| `otrasLecturas` | Agrupadas por pregunta: «¿Qué era la expansión? 1: …» | 10 a 15 |

- Una afirmación tiene de una a tres frases y no pasa de 55 palabras.
- El texto ronda las 850 a 1.500 palabras, contadas con `lectura.ts --medidas`. Es una consecuencia, no una meta: no se rellena.
- El mismo dato no se explica dos veces. «Preguntas» puede resumir lo que otra sección desarrolla.

## 6. Que se entienda a la primera

**La prueba:** alguien que no sabe de Biblia ni de hebreo lee la frase una vez y puede decir qué significa. Si tiene que volver atrás, se reescribe. Qué buscar:

1. Una frase a la que le falta el sujeto, el verbo o la unión con la anterior.
2. Una referencia suelta: «esa idea», «las dos», «la otra lectura», sin que quede claro cuál.
3. Un nombre, una obra o un término que nadie presentó. Es el fallo más frecuente.
4. Una frase hecha o una imagen que se puede tomar al pie de la letra.

**Obligatoria:** el lector no supo qué significa o entendió otra cosa. **Opcional:** lo entendió al releer. Al corregir no cambian los datos, las fuentes ni la atribución.
