## Why

El catálogo Harness Rules (HR) ya existe y es consultable (6 reglas core, índice, CLIs, schema, pre-commit), pero es **pasivo**: nada lo pone delante de la IA o del desarrollador en el momento en que importa. El sistema Business Rules (BR) ya demuestra el patrón de activación en tres capas — inyección en prompt (`inject-prompt-context.ts`), detección de conflictos al proponer (`openspec/config.yaml`), y un gate en `Write` (`architecture-checkpoint.ts`). Este change activa HR replicando esa mecánica, **adaptada a la naturaleza distinta de las HR**: son constraints arquitectónicos estables (se CUMPLEN o se VIOLAN), no invariantes de negocio que se cristalizan post-implementación.

## What Changes

Cinco componentes de activación. Ninguno toca el catálogo HR existente (reglas, runtime, CLIs) — solo lo conectan a los puntos donde guía.

- **Skill `harness-rules-guard`** (`.claude/skills/harness-rules-guard/`): guía advisory análoga a `business-rules-guard`, con framing de CONSTRAINT (no "memoria post-implementación"), entry routes propias, referencia a `blueprint/harness-rules-index.json` por `byPath`/`byKeyword`, y la semántica COMPLY/VIOLATE.
- **Inyección en prompt** (extensión de `.claude/hooks/inject-prompt-context.ts`): el hook `UserPromptSubmit` carga además el índice HR e inyecta un bloque SEPARADO con framing de constraint y presupuesto top-N propio. El comportamiento BR queda **intacto**.
- **Mensajería rule-aware en el checkpoint** (extensión de `.claude/hooks/architecture-checkpoint.ts`): cuando el gate estructural existente YA dispara sobre un fichero nuevo, su mensaje AÑADE los HR-IDs que gobiernan ese path (lookup read-only reusando `rulesByPath`/`globToRegex` de `scripts/_catalog-runtime/glob.ts`). **No** añade condiciones de bloqueo nuevas.
- **Content-guard de reglas mecánicas** (nuevo hook `.claude/hooks/harness-rules-content-guard.ts`, `PreToolUse` sobre `Write`/`Edit`/`MultiEdit`): escanea el contenido del tool y BLOQUEA (exit 2 + cita la regla) patrones mecánicos sin ambigüedad. Primer caso: `HR-ACL-001` (`as unknown as`). **Catalog-driven**: lee los patrones de un campo opcional `detect` en la regla HR, propagado al índice — el hook no hardcodea conocimiento de reglas.
- **Detección de conflictos al proponer** (bloque SIBLING `harness_rules:` en `openspec/config.yaml`): durante `/opsx:propose`, instruye a consultar el índice HR por path y declarar en el proposal una sección `## Harness rules applicable` con COMPLY / VIOLATE / DEROGATE por regla. HALT solo si el approach VIOLA una HR blocking.

Cambio de soporte: extender `docs/harness-rules/_schema.json` con la propiedad opcional `detect` y propagarla en `scripts/harness-rules/generate-index.ts` (vía el `readFields` de la regla) al índice.

**Decisión de alcance — por qué las HR semánticas NO se bloquean por path:** `HR-MODULES-001` ("no shadow module") y `HR-BRIDGES-001` ("cross-BC en `@bridges/`") son semánticas — un glob de path no distingue un flow nuevo legítimo de un shadow module, ni un adapter within-BC de uno cross-BC mal ubicado. Bloquear por path produciría falsos positivos sobre operaciones normales. Su enforcement se queda en la capa advisory (skill + inyección + mensajería del checkpoint); el juicio lo hace la IA guiada. Solo las reglas **content-detectables sin ambigüedad** (HR-ACL-001) reciben dientes de bloqueo.

## Capabilities

### New Capabilities

Ninguna. La activación es parte del mismo sistema; sus requisitos extienden la capability existente.

### Modified Capabilities

- `harness-rules-catalog`: ADDED requirements para las tres capas de activación (prompt-time injection, propose-time conflict-detection, write-time rule-aware messaging + content enforcement), el skill guard, y el campo `detect` del schema. No se modifica ni elimina ningún requisito existente del catálogo (parser, índice, validate, check, seed rules) — solo se añaden los de activación.

## Harness rules applicable

Auto-análisis de este propio change (dogfooding de la convención que introduce):

- `HR-ACL-001` — **COMPLY**: los hooks y scripts TS nuevos/modificados (`harness-rules-content-guard.ts`, extensiones de los hooks, `generate-index.ts`) no usarán `as unknown as`; tipos honestos y guards de runtime.
- `HR-CODEGEN-001`, `HR-MODULES-001`, `HR-BRIDGES-001`, `HR-PORTS-001`, `HR-MODES-001` — **N/A**: este change vive en `.claude/`, `openspec/`, `docs/` y `scripts/`; no toca código generado por catalyst, módulos NestJS, cross-BC, ni `@aurora`.

(Irónicamente, este es el primer change que ejercita la sección `## Harness rules applicable` que él mismo crea.)

## Business rules affected

None. El catálogo Business Rules está vacío (`totalRules: 0`); este change no introduce, deroga ni extiende ninguna BR. El comportamiento del sistema BR (inject-prompt-context, architecture-checkpoint, config.yaml propose) se **preserva** — es una invariante verificada en tasks.

## Impact

- **Código nuevo**: `.claude/skills/harness-rules-guard/` (SKILL.md + references), `.claude/hooks/harness-rules-content-guard.ts`.
- **Código extendido (comportamiento BR preservado)**: `.claude/hooks/inject-prompt-context.ts`, `.claude/hooks/architecture-checkpoint.ts`, `.claude/settings.json` (registro del nuevo hook), `openspec/config.yaml` (guía HR plegada en `context:` + `rules`), `docs/harness-rules/_schema.json` (campo `detect`), `scripts/harness-rules/generate-index.ts` (propagación de `detect`).
- **Reutilización**: `scripts/_catalog-runtime/glob.ts` (`rulesByPath`/`globToRegex`) — la fontanería de lookup por path ya existe de la consolidación.
- **Dependencias**: ninguna nueva.
- **Riesgos**: (1) regresión del comportamiento BR en los hooks compartidos — mitigado por verificación explícita en tasks; (2) falsos positivos del content-guard — acotado a patrones mecánicos sin ambigüedad, catalog-driven con `message` por regla; (3) el campo `detect` no debe romper `hr:generate`/`hr:validate` ni el conteo de 6 reglas — verificado en tasks.
- **APIs públicas**: nuevas — la skill `harness-rules-guard` (auto-invoke) y la sección `## Harness rules applicable` en proposals futuros.
