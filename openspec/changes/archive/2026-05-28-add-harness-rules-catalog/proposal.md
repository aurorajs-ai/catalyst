## Why

Las guías arquitectónicas y de framework del proyecto (Shadow Module Antipattern, ubicación cross-BC en `@bridges/`, ports/adapters por defecto en `@aurora ↔ app`, Solution mode YAGNI, prohibición de ACLs fake via double cast, archivos generados editables con `.origin`) viven dispersas entre engram, skills, CLAUDE.md y memoria del usuario. Las skills no enforcan (son triggers descriptivos por matching de palabras en el system reminder, no interceptores de acciones); engram es portable pero NO human-readable (el equipo no puede browsear el catálogo como markdown); CLAUDE.md no puede crecer más.

Aurora Catalyst ya tiene un sistema **Business Rules (BR)** robusto, human-readable, indexado y portable. Replicamos su patrón para guías arquitectónicas — el sistema **Harness Rules (HR)** — manteniendo el plumbing compartido para no duplicar mantenimiento.

## What Changes

- **Runtime compartido**: extraer la lógica común (parser de catálogo, normalización de frontmatter, walk de repo-root) de `scripts/business-rules/` a `scripts/_catalog-runtime/`. Refactor mínimo del BR existente importando del runtime; **comportamiento preservado** (validado por snapshot test del índice byte-equal antes/después).
- **Catálogo HR**: nueva capability `harness-rules-catalog` con CLIs propias `scripts/harness-rules/{generate-index,validate-catalog,check}.ts` (sin `audit`/`document`/`promote` en esta entrega — quedan para slice posterior).
- **Schema HR**: `docs/harness-rules/_schema.json` variante del BR — `bounded_contexts.minItems: 0` (scope `project` admite array vacío), `aggregates` opcional (las HRs no anclan a agregados), nuevo campo `scope: project | bc-bound | multi-bc`.
- **Ubicación dual del catálogo**: `blueprint/harness-rules/<topic>.md` (reglas core del framework, project-wide) y `blueprint/<bc>/harness-rules/<topic>.md` (reglas bc-bound, solo activas si el BC está instalado). La portabilidad la da el filesystem, igual que las BRs.
- **Pnpm scripts**: `hr:generate`, `hr:validate`, `hr:check` paralelos a `br:*`.
- **Pre-commit hook**: `.husky/pre-commit` extendido para regenerar+validar el catálogo HR cuando cambien archivos `blueprint/harness-rules/**` o `blueprint/*/harness-rules/**`.
- **6 seed rules iniciales** (todas `scope: project`, todas migradas desde memos de auto-memory verificados):
  - `HR-MODULES-001` — Shadow Module Antipattern (`modules.md`).
  - `HR-BRIDGES-001` — Cross-BC ports y adapters viven en `@bridges/` (`bridges.md`).
  - `HR-CODEGEN-001` — Generated files son editables; `.origin` reconcilia (`generated-code.md`).
  - `HR-PORTS-001` — Default a ports/adapters para deps cross-layer `@aurora ↔ app` (`ports-adapters.md`).
  - `HR-MODES-001` — Solution mode = YAGNI sobre el campo afectado (`dev-modes.md`).
  - `HR-ACL-001` — Sin ACLs fake via `as unknown as` double cast (`types-acl.md`).

**No incluido en este change** (slices posteriores, cada uno con su propio `opsx`):

- Skill `harness-rules-guard` con `auto_invoke` + extensión de `openspec/config.yaml` para inyectar HRs en `/opsx:propose` (paralela al conflict detection actual de BR).
- Slash commands `/harness-rules:document` y `/harness-rules:promote` + scripts `audit`/`document`/`promote` para HR.
- Migración masiva del resto de memorias arquitectónicas de engram al catálogo HR (lazy bootstrap).

## Capabilities

### New Capabilities

- `harness-rules-catalog`: sistema de catálogo de Harness Rules — runtime compartido con BR, parser/índice/validate/check propios, schema HR, integración pre-commit, formato de archivo (frontmatter + Enunciado + decision matrix + Anchor patterns). Cubre los 6 seed rules como contenido inicial.

### Modified Capabilities

Ninguna. El refactor de `scripts/business-rules/` para importar de `_catalog-runtime/` es un cambio interno que **preserva** el comportamiento observable del sistema BR existente. La capability BR no cambia su contrato; la garantía la da el snapshot test del índice byte-equal.

## Business rules affected

None. El catálogo Business Rules está vacío (`totalRules: 0` en `blueprint/business-rules-index.json`) y este change no introduce, deroga, ni extiende ninguna BR. El refactor de scripts del BR es interno y queda cubierto por el snapshot test de regresión.

## Impact

- **Código nuevo**: `scripts/_catalog-runtime/`, `scripts/harness-rules/`, `blueprint/harness-rules/` (6 archivos topic), `docs/harness-rules/{_schema.json,INDEX.md}`, `blueprint/harness-rules-index.json` (generado).
- **Código refactorizado preservando comportamiento**: `scripts/business-rules/*.ts` (imports apuntando a `_catalog-runtime/`).
- **Configuración**: `package.json` (3 pnpm scripts nuevos), `.husky/pre-commit` (bloque paralelo para HR).
- **Dependencias**: ninguna nueva. Se reutilizan `fast-glob`, `gray-matter`, `ajv`, `ajv-formats` que ya están en el proyecto.
- **APIs públicas (slash commands, skills)**: ninguna en este change. La integración con `/opsx:propose` y la skill `harness-rules-guard` quedan para slice S3 posterior.
- **Riesgos**: refactor de código probado en producción mitigado por snapshot test obligatorio. Asunción a verificar durante implementación: existencia del hook `.claude/hooks/architecture-checkpoint.ts` referenciado en `HR-MODULES-001` (si no existe, el anchor pattern cae a vigilancia manual — se marca `[VERIFICAR]` en el cuerpo de la regla).
