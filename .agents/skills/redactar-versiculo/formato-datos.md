# Formato de los datos

Los contratos mandan: `src/contratos/`. Aquí está lo que más se olvida.

## Comentario

```yaml
# Borrador del comentario de Génesis 1:6. Pendiente de revisión humana.
versionEsquema: 1
estado: borrador
revisadoPor: null
fechaRevision: null
huellaRevisada: null
tipo: versiculo # pericopa si el ancla es un rango
ancla: Gen.1.6
asistidoPorIA: true
fuentes: # cada fuente citada abajo, una vez y ninguna más
  - bdb-1906
secciones:
  explicacion:
    - tipo: linguistica
      subtitulo: "En pocas palabras"
      texto: "…"
      refs: ["Gen.1.7"]
      fuentes:
        - id: bdb-1906
          localizador: "s. v. רָקִיעַ"
  palabras:
    - idOrigen: "01fsu" # רָקִיעַ rāqîaʿ
      afirmaciones: []
```

Las dos secciones que salen de datos propios:

```yaml
  traducciones: # «Por qué tu Biblia dice eso». Una sola entrada, o ninguna
    - idOrigen: "01fsu" # la palabra hebrea
      versiones: # dos o más. La página las ordena por año
        - expresion: "expansión" # hasta 6 palabras, nunca el versículo
          biblias:
            - id: rv1909
              localizador: "Génesis 1:6"
        - expresion: "bóveda"
          biblias:
            - id: dhh-1996
              localizador: "Génesis 1:6"
      afirmaciones: [] # qué dice el hebreo que explica la diferencia
  otrasLecturas:
    - tipo: interpretativa
      pregunta: "¿Qué era la expansión?" # igual en todas sus lecturas, que van seguidas
      subtitulo: "El espacio del aire" # la respuesta corta, sin número
      texto: "…"
      atribucion: "Abraham Ibn Ezra, y Keil y Delitzsch"
      autores: ["Abraham Ibn Ezra", "Keil y Delitzsch"] # como en la tabla de presentaciones
```

- Una Biblia que se cita por primera vez necesita su registro en `data/fuentes/`, con `tipo: edicion-del-texto`, `nombreCorto` y el año de la edición leída.
- `autores` no lleva a quien objeta. Sin `pregunta`, la lectura queda fuera del cuadro.

| `tipo` | Cuándo | Exige |
|---|---|---|
| `linguistica` | palabras, gramática, recuentos | fuente |
| `historica` | el mundo antiguo, la historia de una idea | fuente |
| `literaria` | lo que se ve en el propio texto bíblico | `refs` o fuente |
| `interpretativa` | lo que alguien entiende | fuente y `atribucion` |

- `atribucion` nombra a todas las personas u obras de la afirmación, también a quien objeta: «…; en contra, John Skinner».
- Marcas permitidas en `texto`: `*cursiva*`, `[[tr:…]]`, `[[he:…]]` y `[[ref:…]]`, sin anidar. `subtitulo`, sin marcas.
- `preguntas` lleva siempre `subtitulo`. Si el contrato del repo aún no acepta esa clave, el validador lo dirá: se avisa, no se mueve a otra sección.

## Referencia cruzada

`data/referencias/Gen.1.6--Ps.19.1.json`. La `nota` es texto plano, una frase, sin marcas.

```json
{
  "origen": "Gen.1.6",
  "destino": "Ps.19.1",
  "tipo": "tematica",
  "procedencia": "editorial",
  "nota": "…"
}
```

## Ficha

Campos y límites en [docs/seo.md](../../../docs/seo.md). El título repite palabras del final de la dirección.

## Fuente nueva

Los datos bibliográficos salen de la propia obra. `url` lleva al pasaje si se puede. `verificadaPor` y `fechaVerificacion`, en `null`.

## Glosas y léxico

- Una glosa por segmento, con el `idPalabra` y el índice de `data/original/oshb/normalizado/`.
- Los prefijos llevan solo `texto`. La base lleva `sentido`, el de su entrada en `data/lexico/`.
- Si la glosa solo cambia de género, número o tiempo, `flexion: true`. Si se aparta del léxico, `desvio` con el motivo.
- Un lema sin entrada necesita `data/lexico/<lema>.json`: la forma y el sentido salen de OSHB HebrewLexicon (`oshb-hebrewlexicon`), en el commit registrado.
