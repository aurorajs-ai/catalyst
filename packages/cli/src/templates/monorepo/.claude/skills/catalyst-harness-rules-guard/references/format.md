# Format reference — Harness Rules Catalog

Exact, mandatory format of an HR rule file — frontmatter, scope semantics,
language mix, state/severity, the canonical section template, and how to
create/derogate/modify a rule. For the orientation map, see
`docs/harness-rules/README.md`. For how activation works, see `enforcement.md`.

---

## Layout del archivo

```
blueprint/harness-rules/<topic>.md              # core (scope: project)
blueprint/<bounded-context>/harness-rules/<topic>.md   # bc-bound / multi-bc
```

- Un archivo por **topic**, no por agregado. El nombre describe el tema
  (`modules`, `bridges`, `ports-adapters`, `generated-code`, `dev-modes`,
  `types-acl`) porque las HR son mayoritariamente procedurales.
- Una regla vive en **un único archivo de topic**.
- El parser globbea **ambos** patterns: `blueprint/harness-rules/*.md` (core) y
  `blueprint/*/harness-rules/*.md` (bc-bound / multi-bc). Si un BC no se instala,
  su carpeta no existe y sus HR no aparecen en el índice.

---

## Frontmatter file-level (obligatorio)

```yaml
---
scope: project # project | bc-bound | multi-bc
bounded_contexts: [] # vacío para project; kebab-lowercase para bc-bound/multi-bc
last_updated: 2026-05-28 # ISO YYYY-MM-DD
keywords: # ≥1, BILINGÜE deliberado (español + inglés)
  - shadow module
  - módulo paralelo
paths: # ≥1; cada uno empieza por backend/ frontend/ blueprint/ scripts/ docs/
  - backend/src/@app/**/*.module.ts
detect: # OPCIONAL — solo para reglas mecánicamente detectables por contenido
  pattern: 'as unknown as'
  message: 'HR-ACL-002 (blocking): double cast prohibido. …'
---
```

| Campo              | Tipo            | Notas                                                                                          |
| ------------------ | --------------- | ---------------------------------------------------------------------------------------------- |
| `scope`            | enum (string)   | **Obligatorio, HR-only.** `project` (core, `bounded_contexts: []`), `bc-bound` (1 BC), `multi-bc` (≥2 BCs). BR no tiene este campo. |
| `bounded_contexts` | string[]        | `minItems: 0`. Vacío para `project`; kebab-lowercase para bc-bound/multi-bc. (BR exige ≥1.)    |
| `aggregates`       | string[]        | **Opcional** en HR (BR lo exige). Las HR procedurales NO declaran `aggregates`.                |
| `last_updated`     | string (date)   | `YYYY-MM-DD`. Refrescar tras cualquier cambio significativo.                                   |
| `keywords`         | string[]        | ≥1, bilingüe deliberado. Lo usa el inject hook (scoring por keyword) y el índice `byKeyword`.  |
| `paths`            | string[]        | ≥1, globs respecto a la raíz. Top-level: `backend/`, `frontend/`, `blueprint/`, `scripts/`, `docs/`. Alimenta `byPath`. |
| `detect`           | object          | **OPCIONAL.** `{ pattern: string, message: string }`, `additionalProperties: false`. Presente solo en reglas content-blocked. Ver abajo. |

Validado contra `docs/harness-rules/_schema.json` por `pnpm hr:validate`
(`additionalProperties: false`: no metas otras keys).

### El campo `detect` (content-blocked rules)

`detect` es lo que hace una regla **content-blocked** (ver `enforcement.md`).
Solo declarado en reglas cuyo patrón es mecánicamente detectable sin ambigüedad.

```yaml
detect:
  pattern: 'as unknown as' # substring literal por defecto (sin sorpresas de regex)
  message: 'HR-ACL-002 (blocking): …mensaje completo que el content-guard escribe a stderr al bloquear…'
```

- `pattern` se trata como **substring literal** por defecto: seguro, sin
  comportamiento regex inesperado.
- `message` es el texto exacto que el content-guard emite cuando bloquea — debe
  citar el id y explicar la alternativa correcta.
- Se propaga al índice como `byId[id].detect` vía `pnpm hr:generate`.
- **Qué reglas son content-blocked se lee del índice** (`byId[<id>].detect` en
  `blueprint/harness-rules-index.json`), nunca de una lista escrita en prosa: hoy lo
  declaran `HR-ACL-002` (`as unknown as`) y `HR-DOCS-001` (plantilla de regla en
  los README de orientación de `docs/`). Toda regla sin `detect` es advisory.
- Añadir una regla mecánica nueva = añadir `detect` a su `.md` (catalog-driven);
  el content-guard NO hardcodea reglas.

---

## Scope (semántica)

`scope` gobierna dónde aplica la regla y cuándo aparece en el índice:

| `scope`    | `bounded_contexts`        | Aparece en el índice cuando…                                 |
| ---------- | ------------------------- | -------------------------------------------------------------- |
| `project`  | `[]` (vacío, obligatorio) | Siempre. Regla core/global, sin anclaje a BC.                  |
| `bc-bound` | exactamente un BC          | El BC declarado está instalado (`blueprint/<bc>/` existe).        |
| `multi-bc` | dos o más BCs              | **TODOS** los BCs declarados están instalados.                 |

La regla **multi-bc "ALL declared BCs installed"** es deliberada: si la integración no es
físicamente posible por presencia parcial de BCs, citar la regla sería ruido y produciría reglas
zombi por diseño.

---

## Mezcla deliberada de idiomas

Idéntica a la de BR. Es una decisión de diseño **explícita**:

| Elemento                                | Idioma                          |
| --------------------------------------- | -------------------------------- |
| Prosa (enunciados, glosarios, matrices) | **Español**                     |
| Identificadores (IDs, frontmatter keys) | **Inglés**                      |
| Rutas, paths, JSON keys, citaciones     | **Inglés**                      |
| Keywords                                | **Bilingüe** (español + inglés) |

> **CRÍTICO — DO NOT HARMONIZE**: ningún agente, script ni dev debe "armonizar" la mezcla a un solo
> idioma. Si ves "español + inglés" en una regla, es a propósito.

---

## Encabezado humano

Bajo el frontmatter, antes de las reglas:

```markdown
# <título humano del topic>

> **Glosario**:
>
> - **<término>**: <definición breve>
> - **<término>**: <definición breve>

---
```

---

## Sección por regla (canónica)

Cada regla sigue este orden:

````markdown
## HR-<TOPIC>-<NNN> — <Título corto en español>

| Campo     | Valor                                 |
| --------- | ------------------------------------- |
| Estado    | `active` \| `derogated` \| `proposed` |
| Severidad | `blocking` \| `informational`         |
| Origen    | <cita de fuente: memo o spec>         |

### Enunciado

<Una o dos frases en español describiendo la convención.>

### Casos exhaustivos

<!-- DECISION MATRIX: situación → ¿permitido? → acción correcta -->

| #   | Situación | ¿Permitido? | Acción correcta |
| --- | --------- | ----------- | --------------- |
| 1   | …         | SÍ          | …               |
| 2   | …         | **NO**      | …               |

### Anchor patterns

<!-- globs / heurísticas que el content-guard o un futuro guard vigila -->

- <glob o heurística>

### Implementa

<!-- OPCIONAL. Si lo incluyes, cada `path` en backticks DEBE resolver en disco
     o `hr:validate` sale con exit 2 (warning). Si dudas, OMÍTELO y referencia
     la fuente en prosa. -->

### Tests

<!-- OPCIONAL -->

### Reglas relacionadas

- **HR-XXX-NNN** — <relación corta>
````

---

## Reglas estilísticas

- **Heading de regla**: `## HR-<...> — <título>`. El separador entre id y título
  es el **EM-DASH** `—` (U+2014) con un espacio a cada lado, no `-`. El parser
  compartido (`scripts/_catalog-runtime/`) lo usa para detectar reglas; su regex
  admite tanto `BR-...` como `HR-...`.
- **Tabla de metadatos**: va INMEDIATAMENTE tras el heading. Dos primeras filas
  cabecera (`| Campo | Valor |`) y separador. Los valores enum entre backticks
  (`` `active` ``, `` `blocking` ``); `Origen` en texto libre sin backticks.
- **Casos exhaustivos = decision matrix**: columnas `# | Situación | ¿Permitido?
  | Acción correcta`. `¿Permitido?` es `SÍ` / `**NO**` / `—`. (En BR esta tabla
  es rangos input/output → resultado; en HR es la decision matrix.) **No menos de
  dos casos** — incluye al menos un caso negativo.
- **Anchor patterns**: globs o heurísticas concretas. Para una regla
  content-blocked, deben describir el mismo patrón que su `detect.pattern`.

---

## Secciones obligatorias y opcionales

- **Obligatorias** en toda regla: tabla de metadata (Estado/Severidad/Origen),
  `### Enunciado`, `### Casos exhaustivos`, `### Anchor patterns`.
- **Opcionales**, según la naturaleza de la regla:
  - `### Implementa`: cuando la regla ancla a líneas concretas verificadas.
    (En BR es obligatorio; en HR opcional — muchas HR no anclan a un fichero.)
  - `### Tests`: cuando hay tests linkeables.
  - `### Reglas relacionadas`: cuando hay relación semántica con otras HR.
  - `### Derogación`: cuando `Estado: derogated`.
- **NO existen en HR** (sí en BR): `### Diagrama de cascada` (las HR no describen
  cascadas de negocio) ni `### Asunciones a verificar`.

---

## Diferencias de formato HR vs BR (resumen)

| Aspecto                 | Business Rules (BR)                | Harness Rules (HR)                                  |
| ----------------------- | ---------------------------------- | --------------------------------------------------- |
| `scope`                 | No existe.                         | Obligatorio (`project \| bc-bound \| multi-bc`).    |
| `bounded_contexts`      | ≥1 obligatorio.                    | `minItems: 0` (vacío para `project`).               |
| `aggregates`            | Obligatorio.                       | **Opcional.**                                       |
| `detect`                | No existe.                         | **Opcional**; declararlo hace la regla content-blocked (quiénes lo declaran, en el índice). |
| `### Implementa`        | Obligatorio.                       | **Opcional.**                                       |
| `### Tests`             | Opcional.                          | Opcional (igual).                                   |
| `### Anchor patterns`   | No existe.                         | **Añadido** (globs/heurísticas para el guard).      |
| `### Casos exhaustivos` | Rangos input/output → resultado.   | **Decision matrix**: situación → ¿permitido? → acción. |
| `### Diagrama de cascada` | Disponible.                      | No aplica.                                          |

---

## Estado y severidad

### Estado

| Valor       | Significado                                                 |
| ----------- | ----------------------------------------------------------- |
| `active`    | Convención vigente. (Las seis seed rules son `active`.)     |
| `derogated` | Reemplazada o retirada. Su id queda permanentemente tomado. |
| `proposed`  | Documentada pero aún no vigente.                            |

Solo las reglas `active` gobiernan (inject, propose, content-guard las filtran).

### Severidad

| Valor           | Significado                                                                   |
| --------------- | ----------------------------------------------------------------------------- |
| `blocking`      | Romperla rompe la arquitectura o introduce un anti-patrón estructural grave.  |
| `informational` | Orientación de criterio. Su violación genera fricción, no rotura estructural. |

Solo dos niveles, sin "warning" intermedio — por ejemplo, `HR-ARTIFACTS-001` es `informational`. La
severidad gobierna el HALT del propose: solo un VIOLATE de una regla `blocking` detiene
`/openspec-propose`.

---

## Origen — procedencia del enunciado

La tercera fila de la tabla de metadata NO es decorativa: `Origen` **debe citar
una fuente verificada** de la que sale el enunciado. Una HR se escribe cuando la
convención **ya existe y está validada en el código**; las reglas no se inventan
por adelantado.

| Fuente admisible                             | Ejemplo                                                            |
| -------------------------------------------- | ------------------------------------------------------------------ |
| Memo de auto-memoria (`feedback_*.md`)       | `feedback_shadow_module_antipattern.md` (para `HR-MODULES-001`)    |
| Spec OpenSpec existente                      | `openspec/specs/cross-bc-ports/spec.md` (para `HR-BRIDGES-001`)    |
| Decisión arquitectónica ya registrada        | change `atomic-update-payload-diff`, design D2/D7 (para `HR-PERSISTENCE-001`) |

Si no puedes citar ninguna, la convención aún no está validada y no hay regla
que escribir todavía.

---

## Cómo crear, derogar y modificar reglas

A diferencia de BR, **HR no tiene `promote` ni `document`**: no se cristalizan por cambio archivado
ni se bootstrappean desde el código de un agregado. Una HR es una **restricción arquitectónica** y su
catálogo se opera a mano, por decisión deliberada. Hay tres rutas de interacción con el catálogo:

| Ruta                               | Cuándo aplica                                                                                  | Qué haces                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| **Consultar antes/durante codear** | Vas a tocar un path que gobierna una HR activa, o un write fue bloqueado citando un `HR-*` id  | Busca en `harness-rules-index.json` (`byPath` / `byKeyword` / `byId`), lee, COMPLY |
| **Declarar en `/openspec-propose`**    | El cambio toca paths gobernados; registras `## Harness rules applicable` en `proposal.md`      | Por cada regla que gobierna: **COMPLY** / **VIOLATE** / **DEROGATE**               |
| **Editar el catálogo**             | Una convención cambió de verdad y la regla debe retirarse o reemplazarse                       | Derogar + crear nueva con ID nuevo; `pnpm hr:generate && pnpm hr:validate`         |

> **Crear, editar o borrar una HR es siempre la tercera ruta (edición directa).** No busques un
> `/harness-rules:promote` ni un `/harness-rules:document`: no existen por diseño. Como crear o retirar
> una HR cambia una convención del proyecto, **envuélvelo idealmente en su propio cambio OpenSpec**.

### Crear una regla nueva

Editar a mano el `.md` del topic correspondiente:

1. Elige el archivo por **topic**, no por agregado: `blueprint/harness-rules/<topic>.md` (core) o
   `blueprint/<bc>/harness-rules/<topic>.md` (bc-bound / multi-bc).
2. Asigna un ID nuevo `HR-<TOPIC>-<NNN>` (secuencial dentro del prefijo de topic; no reusar
   derogados). Recuerda el **EM-DASH** `—` (U+2014) en el heading: `## HR-... — <título>`.
3. Completa las secciones obligatorias: tabla de metadata (Estado/Severidad/Origen), `### Enunciado`,
   `### Casos exhaustivos` (decision matrix, **mínimo 2 casos con al menos uno negativo**),
   `### Anchor patterns`. `### Implementa` y `### Tests` son opcionales.
4. **Si la regla es mecánicamente detectable por contenido**, añade el bloque `detect: { pattern,
   message }` al frontmatter para hacerla _content-blocked_ (un content-guard `PreToolUse` bloquea
   writes que casen el patrón; qué reglas lo declaran hoy se consulta en el índice,
   `byId[<id>].detect`). Si no, omítelo: la regla es _advisory_ y
   su enforcement es el criterio del agente + la skill + la inyección en prompt/propose.
5. `pnpm hr:generate && pnpm hr:validate` (o lo hace la pre-commit hook al commitear).

### Derogar una regla (= "borrar")

Las reglas **no se borran ni se editan en su semántica**. Para retirar o reemplazar una:

1. Localízala: `pnpm hr:check HR-MODULES-001`.
2. En su `.md`, cambia la fila `Estado` de la tabla de metadata a `derogated` y anota en `Origen` la
   regla sustituta.
3. Añade una sección `### Derogación` al final del cuerpo (fecha + razón en una frase).
4. Si hay sustituta, créala con un **ID nuevo** (no reuses el derogado) y enlázalas en
   `### Reglas relacionadas`.
5. `pnpm hr:generate && pnpm hr:validate`.

> Derogar una HR es **raro** y es en sí una decisión arquitectónica — no un efecto colateral de un
> proposal ordinario. La regla derogada permanece visible para que las citas `HR-*` históricas en
> código y PRs sigan siendo unívocas.

### Modificar una regla (= derogar + crear)

Cambiar la semántica equivale a derogar la antigua y crear una nueva con ID nuevo. Sigue "Derogar" +
"Crear".

**Edits permitidos en sitio sin derogar** (no son cambios semánticos):

- Corregir typos, gramática, formato; reformular sin alterar significado.
- Arreglar paths rotos en `### Implementa` / `### Tests`.
- Refrescar `last_updated`.

**Cambios que exigen derogación**: cambiar el resultado de un caso ya enumerado, el significado del
`### Enunciado`, o la severidad (`blocking` ↔ `informational`).

### COMPLY / VIOLATE / DEROGATE (vocabulario de propose, NO `mantiene`/`deroga`/`extiende`)

En la sección `## Harness rules applicable` de un `proposal.md`, cada regla que gobierna un path
tocado se resuelve con exactamente UNA de:

- **COMPLY** — el enfoque honra la regla. Es el default y el resultado deseado.
- **VIOLATE** — el enfoque la rompe. Para una regla `blocking` esto **detiene** `/openspec-propose` y
  exige decisión del usuario; para `informational` se reporta sin detener.
- **DEROGATE** — decisión deliberada de retirar/reemplazar la regla (su propio cambio arquitectónico).

> **No hay subsección "Nuevas" en un proposal de HR.** Un proposal **registra compliance con el
> catálogo EXISTENTE**; no declara HR a crear después (eso es vocabulario de BR). Si ninguna regla
> activa gobierna los paths tocados, escribe `None`.

---

## Errores comunes y cómo evitarlos

| Error                                                   | Síntoma                                          | Solución                                                  |
| ------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------- |
| Heading con `-` en vez de `—`                           | El parser no detecta la regla                    | Usar siempre `—` (U+2014).                                |
| Id con minúsculas o sin guiones                         | `hr:validate` rechaza el archivo (exit 1)        | `HR-MODULES-001`, no `Hr-modules-1`.                      |
| Declarar `aggregates` en una HR procedural por costumbre | Ruido; campo innecesario                         | Omitir `aggregates` salvo regla aggregate-specific.       |
| `detect.message` sin citar el id                        | El bloqueo del content-guard no explica la regla | Empezar el `message` por `HR-<...> (<severidad>):`.       |
| Path inexistente en `### Implementa`                    | `hr:validate` exit 2 (warning)                   | Citar solo paths verificados o referenciar la fuente.     |
| Editar el índice o `INDEX.md` a mano                    | Drift con el catálogo                            | `pnpm hr:generate`.                                       |
| "Armonizar" la mezcla de idiomas                        | Pérdida de keywords bilingües y convención       | NO armonizar; es deliberada.                              |
