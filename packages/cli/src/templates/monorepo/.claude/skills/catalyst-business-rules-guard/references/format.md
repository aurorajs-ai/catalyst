# Format reference — Business Rules Catalog

Formato exacto y obligatorio del catálogo: convención de IDs, frontmatter,
mezcla de idiomas, estado y severidad, y la plantilla canónica por regla. Para
el mapa de orientación del sistema, ver `docs/business-rules/README.md`. Para
el workflow de uso (crear/derogar/modificar), ver `workflow.md`.

---

## Layout del archivo

```
blueprint/<bounded-context>/business-rules/<aggregate>.md
```

- Un archivo por agregado.
- Si una regla afecta a varios agregados o BCs, **vive en UN único archivo**:
  el del agregado donde está su invariante final. Los otros agregados/BCs
  llevan apuntadores cortos sin contenido duplicado.

---

## Convención de identificadores

```
BR-<BOUNDED-CONTEXT>-<AGGREGATE>-<NNN>

Ejemplos:
  BR-IAM-USER-001
  BR-PROD-EVENT-005           (BOUNDED-CONTEXT abreviado a PROD)
  BR-PRODUCTION-HEADER-007    (forma extendida)
```

- **MAYÚSCULAS** deliberadamente. Destacan visualmente como referencias en código, prosa, commits y
  PRs.
- `<BOUNDED-CONTEXT>` y `<AGGREGATE>` pueden ser el nombre completo o una abreviatura coherente. Lo
  importante: estables y únicos dentro del proyecto.
- `<NNN>` es un número secuencial, zero-padded a 3 dígitos, único dentro del agregado.
- **No se reutilizan IDs**. Cuando una regla se deroga, su ID queda permanentemente asignado a su
  lápida (ver «Lápidas de reglas derogadas»). Las reglas siguientes usan IDs nuevos.

---

## Frontmatter file-level (obligatorio)

```yaml
---
bounded_contexts:
  - hub                           # kebab-minúsculas
aggregates:
  - hub/app
  - hub/app-account
last_updated: 2026-05-03            # ISO YYYY-MM-DD
keywords:
  - cabecera de orden                # bilingüe deliberado
  - production order header
  - cascada de revert
  - revert cascade
paths:
  - backend/src/@app/hub/app/**
  - frontend/src/app/domains/admin/apps/hub/app/**
---
```

Campos:

| Campo              | Tipo         | Notas                                                                |
| ------------------ | ------------ | -------------------------------------------------------------------- |
| `bounded_contexts` | string[]     | Plural. Reglas cross-BC listan varios. Coincide con `boundedContextName` del aurora.yaml. |
| `aggregates`       | string[]     | Plural. Cada uno como `<bc>/<aggregate>` en kebab-minúsculas.        |
| `last_updated`     | string (date)| Formato `YYYY-MM-DD`. Refrescar tras cualquier cambio significativo. |
| `keywords`         | string[]     | Bilingüe deliberado (español + inglés). Usado por inject hook + audit.|
| `paths`            | string[]     | Globs respecto a la raíz del repo. Top-level: `backend/`, `frontend/`, `blueprint/`, `scripts/`, `docs/`. |

Validado contra `docs/business-rules/_schema.json` por `pnpm br:validate`.

---

## Mezcla deliberada de idiomas

Esta es una decisión de diseño **explícita** y debe respetarse:

| Elemento                                | Idioma                               |
| --------------------------------------- | ------------------------------------ |
| Prosa (enunciados, glosarios, casos)    | **Español**                          |
| Identificadores (IDs, frontmatter keys) | **Inglés**                           |
| Nombres de archivo y rutas              | **Inglés**                           |
| Citaciones en código (`@rule`)          | **Inglés** (el ID es inglés)         |
| Keywords                                | **Bilingüe** (español + inglés)      |
| Tablas de casos                         | **Español** en cabeceras y contenido |

**Razón**: producto y equipo discuten reglas en español; identificadores estables en inglés evitan
ambigüedades de traducción y se integran con tooling mayoritariamente en inglés.

> **CRÍTICO — DO NOT HARMONIZE**: ningún agente, script ni dev debe "armonizar" la mezcla. Si ves
> "español + inglés" en una regla, es a propósito. Traducir el catálogo a un solo idioma es un
> anti-patrón explícito que `SKILL.md` enumera y la audit detecta.

---

## Encabezado humano

Bajo el frontmatter, antes de las reglas:

```markdown
# Reglas de <Aggregate Humano>

> **Glosario**:
>
> - **<concepto>**: <breve definición>
> - **<concepto>**: <breve definición>

> **Estados de los agregados involucrados** (opcional, recomendado):
>
> | Agregado | Estados                                    |
> | -------- | ------------------------------------------ |
> | Foo      | `STATE_A`, `STATE_B`                       |

---
```

---

## Sección por regla (canónica)

Cada regla sigue este orden estricto:

```markdown
## BR-<BC>-<AGG>-<NNN> — <Título corto en español>

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active` \| `proposed`                                                 |
| Severidad  | `blocking` \| `informational`                                          |
| Origen     | retro-documentada \| openspec/changes/archive/<archive-name>/spec.md   |
| Trigger en | <agregado origen, opcional, en formato bc/aggregate>                   |
| Efecto en  | <agregado destino + campos afectados, opcional>                        |

### Enunciado

<Una o dos frases en español describiendo la regla.>

### Diagrama de cascada
<!-- opcional, solo si la regla describe efectos que se propagan. -->
<!-- omitir si es una validación o un invariante derivado simple. -->


```
trigger
  │
  ▼
condición
  │
  ▼ sí
efecto
```

### Casos exhaustivos

| # | <columna 1> | <columna 2> | ... | Resultado |
| - | ----------- | ----------- | --- | --------- |
| 1 | ...         | ...         | ... | ...       |

### Asunciones a verificar
<!-- opcional -->

- **[VERIFICAR caso N]**: <qué falta confirmar>
- **[ASUNCIÓN]**: <hipótesis que asumimos cierta y por qué>

### Implementa

- `backend/src/@app/<bc>/<agg>/.../<file>.ts:<line>` — <qué hace en el flujo>

### Tests

- `backend/test/.../<file>.spec.ts:'<test name>'`

### Reglas relacionadas

- **BR-XXX-YYY-NNN** — <relación>

```

La sección de una regla derogada no se queda en el archivo del agregado: se mueve a su lápida.

---

## Lápidas de reglas derogadas

Una regla derogada **sale del archivo del agregado** y queda como una fila de

```
blueprint/<bounded-context>/business-rules/_tombstones.md
```

- Un archivo por bounded context: `<bc>` es el directorio del archivo donde vivía la regla (una regla
  con dos BCs en el frontmatter va a la lápida del BC de su archivo).
- Sin frontmatter. Una cabecera corta y una tabla; el guion bajo inicial lo distingue de un agregado.
- El texto completo de la regla no se conserva en el catálogo: se recupera con
  `git log -S "## <ID> —" -- blueprint/<bc>/business-rules/` y en el cambio que la derogó.

```markdown
# Lápidas de hub

> Reglas derogadas de este bounded context. Su identificador no se reutiliza. El texto completo está en
> el historial de git y en el cambio que la derogó.

| ID | Título | Derogada | Cambio | Sucesoras |
| --- | --- | --- | --- | --- |
| BR-HUB-APP-009 | <título de la regla> | 2026-06-12 | `b3655edbb` | BR-HUB-APP-014 |
```

| Columna     | Contenido                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------- |
| `ID`        | El ID de la regla. Queda reservado para siempre.                                               |
| `Título`    | El título del heading.                                                                         |
| `Derogada`  | Fecha ISO `YYYY-MM-DD`.                                                                        |
| `Cambio`    | Dónde viven el texto y el motivo: `openspec/changes/archive/<nombre>/`, `T-<n>` (tarea del Backlog) o un commit entre backticks `` `<sha>` ``. |
| `Sucesoras` | IDs separados por coma de las reglas que la reemplazan, o `—` si se retiró sin sustituta.      |

Un carácter barra vertical dentro del título se escribe `\|`.

`br:generate` indexa cada fila en `byId` con `state: derogated` y un objeto `tombstone`; `br:check <ID>`
y `br:validate:citations` la resuelven. `br:validate` falla si una sección de un archivo de agregado
toma un ID de lápida, si una regla del archivo está en `Estado: derogated`, o si una fila está mal
formada. Un proyecto con reglas derogadas dentro de sus archivos las mueve una sola vez con
`npx tsx scripts/business-rules/migrate-tombstones.ts`.

---

## Reglas estilísticas

- **Heading de regla**: `## BR-<...> — <título>`. El separador entre ID y
  título es siempre el guión largo `—` (U+2014), no `-`. El parser
  (`scripts/business-rules/parse-catalog.ts`) lo usa para identificar reglas.
- **Tabla de metadatos**: las dos primeras filas son cabecera (`| Campo | Valor |`)
  y separador. Los valores enum van entre backticks (`` `active` ``); los
  textos libres (`Origen`, `Trigger en`, `Efecto en`) van sin backticks.
- **Regla que nace de una decisión del equipo**: `Origen` añade su id detrás del cambio o de la
  tarea que la implementó: `openspec/changes/archive/<archive-name>/proposal.md; decision-7`. El
  porqué se queda en la decisión; la regla no lo copia.
- **Tablas de casos**: una columna por dimensión que cambia. La última
  columna debe ser `Resultado` o equivalente. **No aceptar tablas con menos
  de dos casos**.
- **Marcadores de asunción**: siempre dentro de corchetes,
  `[VERIFICAR]` o `[VERIFICAR caso N]` y `[ASUNCIÓN]`. El audit los detecta
  por regex.

---

## Apuntadores en archivos no-dueños (cross-aggregate / cross-BC)

Cuando una regla vive en un archivo (el del agregado del invariante final)
pero afecta a otros agregados o BCs, **los archivos de los otros agregados/BCs
llevan apuntadores**.

Plantilla en agregado origen del trigger (cuando `Trigger en` aplica):

```markdown
## Cascadas que dispara este agregado

- **`<acción>(<entity>)`** → ver **BR-<...>** (<título corto>; vive en
  [`<aggregate>.md`](./<aggregate>.md)).
```

Plantilla en agregado intermedio (cuando es paso medio):

```markdown
## Cascadas que afectan a este agregado

- ← **BR-<...>** (atómica, vive aquí)
- ← **BR-<...>** (vive en [`<other-aggregate>.md`](./<other-aggregate>.md), este es punto medio).
```

Plantilla cross-BC (apuntador desde otro bounded context):

```markdown
## Excepciones por <concepto> que afectan a otros BCs

- <Trigger> → ver **BR-<...>** (<título corto> en
  `<bc-owner>/business-rules/<aggregate>.md`).
```

---

## Secciones obligatorias y opcionales

- **Obligatorias** en toda regla: tabla de metadata (Estado/Severidad/Origen),
  `### Enunciado`, `### Casos exhaustivos`, `### Implementa`.
- **Opcionales**, según naturaleza de la regla:
  - `Trigger en` y `Efecto en` (filas de la tabla): cuando hay un trigger
    explícito y/o efecto en otro agregado.
  - `### Diagrama de cascada`: cuando la regla describe efectos que se
    propagan a través de varios agregados.
  - `### Asunciones a verificar`: cuando hay casos `[VERIFICAR]` o
    `[ASUNCIÓN]` no resueltos.
  - `### Tests`: cuando hay tests linkeables.
  - `### Reglas relacionadas`: cuando hay reglas con relación semántica.

---

## Estado y severidad

Cada regla declara dos dimensiones en su tabla de metadatos:

### Estado

| Valor       | Significado                                                             |
| ----------- | ----------------------------------------------------------------------- |
| `active`    | Implementada y vigente.                                                 |
| `derogated` | Reemplazada o retirada. Solo existe como lápida; su ID queda tomado.    |
| `proposed`  | Documentada pero aún no implementada. Excepción al post-implementation. |

### Severidad

| Valor           | Significado                                                                |
| --------------- | -------------------------------------------------------------------------- |
| `blocking`      | Romperla causa fallo del sistema o comportamiento incorrecto del dominio.  |
| `informational` | Convención u orientación. Su violación no rompe nada pero genera fricción. |

> **Solo dos niveles**, sin "warning" intermedio. Los niveles intermedios generan fatiga.

---

## Errores comunes y cómo evitarlos

| Error                                                       | Síntoma                                       | Solución                                    |
| ----------------------------------------------------------- | --------------------------------------------- | ------------------------------------------- |
| Heading con `-` en vez de `—`                               | El parser no detecta la regla; audit no la lista | Usar siempre `—` (alt+shift+- en macOS).   |
| ID con minúsculas o sin guiones                             | Validador rechaza el archivo                  | `BR-PROD-EVENT-005`, no `Br-prod-event-5`.  |
| Cascada descrita en prosa sin diagrama                      | Lectura confusa para humanos y LLM            | Añadir `### Diagrama de cascada` con ASCII. |
| Tabla de casos con un solo caso                             | Pierde valor (ese era el caso obvio)          | Añadir al menos un caso límite o negativo.  |
| `last_updated` no actualizado tras cambio                   | Audit lo cuenta como antiguo                  | Refrescar al guardar.                       |
| `paths` faltando frontend cuando aplica                     | Inyección de contexto pierde activación       | Añadir glob de frontend si la regla la usa. |
| Apuntador en lugar de regla completa por error de copy/paste| Regla "huérfana" en el archivo destino        | Apuntadores SOLO referencian, no duplican.  |
