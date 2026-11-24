## Context

Aurora Catalyst tiene un sistema **Business Rules (BR)** maduro en `scripts/business-rules/` con parser, índice, validate, check, audit, document y promote. El catálogo BR vive en `blueprint/<bc>/business-rules/<aggregate>.md` y se distribuye automáticamente con cada BC: si un BC no está instalado en un proyecto, sus BRs no aparecen en el índice (portabilidad por filesystem).

Este change introduce un catálogo paralelo — **Harness Rules (HR)** — para reglas arquitectónicas y de framework. La motivación está en `proposal.md`. La pregunta de diseño que resolvemos aquí es: **cómo encajar HR junto a BR sin duplicar lógica, sin romper el comportamiento del BR existente, y sin cerrar puertas para los slices posteriores (skill, integración propose, audit/document/promote, migración masiva)**.

El catálogo BR actualmente está vacío (`totalRules: 0`), pero su infraestructura (parser, índice, hook pre-commit, integración `/opsx:propose` vía `openspec/config.yaml`) está completa y probada. El refactor del BR para compartir runtime debe preservar comportamiento bit a bit.

## Goals / Non-Goals

**Goals:**

- Entregar un sistema HR funcional end-to-end (CLI + schema + seed rules + hook) en este change, no solo el andamiaje.
- Compartir lógica entre BR y HR vía un runtime extraído (`scripts/_catalog-runtime/`) en lugar de duplicar.
- Refactor del BR sin cambios observables: el índice JSON resultante debe ser byte-equal al previo.
- 6 reglas seed codificadas con contenido verificado (cada una proviene de un memo de auto-memory existente, no inventado).
- Cerrar el formato HR (frontmatter + cuerpo) y el schema separado de modo que las HRs `scope: project` no necesiten declarar `aggregates`.

**Non-Goals:**

- **NO** se construye la skill `harness-rules-guard` ni la integración con `/opsx:propose` (slice S3, opsx separado).
- **NO** se implementan `audit.ts`, `document.ts`, `promote.ts` para HR ni sus slash commands (slice S4).
- **NO** se migran las memorias arquitectónicas residuales de engram al catálogo (slice S5, lazy bootstrap).
- **NO** se cambia el comportamiento observable del sistema BR. Su refactor es interno.
- **NO** se inventan reglas nuevas. Las 6 seed rules provienen de memos verificados (`feedback_shadow_module_antipattern`, `feedback_cross_bc_adapter_location`, `feedback_generated_editable_and_ports_default`, `feedback_solution_mode_yagni`, `feedback_no_fake_acl_double_cast`) y de specs existentes (`openspec/specs/cross-bc-ports/spec.md`).

## Decisions

### Decisión 1 — Runtime compartido (`scripts/_catalog-runtime/`) vs duplicación de scripts por catálogo

**Elegimos**: extraer la lógica genuinamente compartida a `scripts/_catalog-runtime/`. CLIs específicas de cada catálogo (`scripts/business-rules/`, `scripts/harness-rules/`) consumen el runtime y aplican sus reglas particulares (schema, paths globbed, formato de salida).

Lo que se extrae:

- `parse.ts` — parser del catálogo con regex genérico `^##\s+([A-Z]{2,}-[A-Z0-9-]+)\s+—\s+(.+?)\s*$` que admite tanto `BR-...` como `HR-...` (y prefijos futuros).
- `types.ts` — `ParsedFile`, `ParsedRule`, `CatalogIndex`, `IndexedRule` genéricos (sin acoplar a BR ni HR).
- `frontmatter.ts` — loader + normalización (Date → ISO string, ya hoy en `parse-catalog.ts`).
- `repo-root.ts` — `findRepoRoot` (búsqueda por `package.json.name === 'aurora-catalyst'`).

Lo que **NO** se extrae (queda en cada CLI):

- Globs concretos (`blueprint/*/business-rules/*.md` vs `blueprint/harness-rules/*.md` + `blueprint/*/harness-rules/*.md`).
- Schema de frontmatter (`docs/business-rules/_schema.json` vs `docs/harness-rules/_schema.json`).
- Reglas de validación específicas (estados, severidades, fields obligatorios).
- Formato del índice JSON (BR y HR mantienen archivos separados).

**Alternativas consideradas:**

- (A) **Duplicar scripts completos**: `scripts/harness-rules/parse-catalog.ts` clon literal del BR. Más rápido al inicio, divergencia silenciosa garantizada en mantenimiento (fix en uno se olvida en el otro).
- (B) **Hacer el BR genérico in-place** (renombrar `scripts/business-rules/` a `scripts/catalog/` con parámetro `--catalog=br|hr`). Refactor más invasivo, rompe imports de scripts externos al refactor, peor evolución independiente.
- (C) **Extraer `_catalog-runtime/` y dejar CLIs delgadas independientes** ← elegido. Refactor quirúrgico, divergencia controlada, cada catálogo evoluciona su CLI sin tocar al otro.

### Decisión 2 — Schema HR separado (`docs/harness-rules/_schema.json`)

**Elegimos**: un schema dedicado para HR.

Diferencias respecto al BR schema:

- `bounded_contexts.minItems: 0` (el BR exige ≥1; las HRs `scope: project` no tienen BC).
- `aggregates` movido de `required` a opcional (las HRs no anclan a agregados).
- Nuevo campo `scope: project | bc-bound | multi-bc` añadido al frontmatter.
- Resto idéntico (`last_updated`, `keywords`, `paths`, patrones de nombrado kebab-lowercase).

**Alternativas consideradas:**

- (A) **Schema unificado con campos opcionales según `catalog_type`**. Posible con `oneOf`/`if-then`, pero complejo de mantener y propenso a errores donde una HR válida pase el schema BR por accidente.
- (B) **Schema HR separado** ← elegido. Más simple, error messages más claros, evolución independiente.

### Decisión 3 — Ubicación dual del catálogo en filesystem

**Elegimos**: dos ubicaciones gobernadas por scope.

```
blueprint/
├── harness-rules/                 # core (scope: project)
│   ├── modules.md
│   ├── bridges.md
│   └── ...
└── <bc>/
    └── harness-rules/             # bc-bound (scope: bc-bound)
        └── <topic>.md             # solo activa si <bc> está instalado
```

El parser globbea **ambos patterns**: `blueprint/harness-rules/*.md` y `blueprint/*/harness-rules/*.md`. La portabilidad la da el filesystem — si un BC no se instala, su carpeta `blueprint/<bc>/harness-rules/` no existe, sus HRs no aparecen en el índice.

**Multi-BC**: una HR con `bounded_contexts: [iam, oauth]` solo se incluye en el índice si **TODOS** los BCs declarados están instalados (`blueprint/iam/` Y `blueprint/oauth/` ambos existentes). Razón: si la integración no es físicamente posible por presencia parcial, citar la regla es ruido y produce reglas zombi por diseño.

**Alternativas consideradas:**

- (A) **Una sola raíz `blueprint/harness-rules/` con `requires:` en frontmatter**. El filtrado por BCs instalados pasa a runtime. Más fragil — las reglas viven separadas del BC que las origina; uninstall implica edición manual.
- (B) **Ubicación dual con scope en filesystem** ← elegido. Hereda el modelo de portabilidad de BR. Cero coordinación manual entre install/uninstall y catálogo.

### Decisión 4 — Formato de ID que refleja el scope

**Elegimos**:

- Core: `HR-<TOPIC>-<NNN>` → `HR-MODULES-001`.
- Bc-bound: `HR-<BC>-<TOPIC>-<NNN>` → `HR-TOOLS-MIGRATIONS-001` (cuando exista).
- Multi-BC: usa el BC primario del frontmatter en el ID, declara el resto como array.

Mantiene paralelismo con BR (`BR-<BC>-<AGG>-<NNN>`). El ID es legible sin abrir el índice: leyendo `HR-TOOLS-MIGRATIONS-001` se entiende que solo aplica si `tools` está instalado.

### Decisión 5 — Diferencias de formato HR vs BR en el cuerpo del archivo

**Elegimos**:

- `### Implementa` y `### Tests` pasan de obligatorios (BR) a opcionales (HR). Muchas HRs son procedurales y no anclan a líneas específicas.
- Se añade `### Anchor patterns`: globs/heurísticas que un futuro guard (slice S3) debe vigilar. Ejemplo: edits a `*.sql` fuera de `backend/src/@app/tools/`.
- `### Casos exhaustivos` se reinterpreta como **decision matrix** (columnas: situación → permitido/no → acción correcta), no como rangos de input/output.

El parser actual extrae reglas por encabezado `## BR-... — ...`. Tras el refactor (Decisión 1), el regex genérico admite ambas familias sin cambios adicionales.

## Risks / Trade-offs

- **[Riesgo]** Refactor de `scripts/business-rules/` toca código probado en producción → **Mitigación**: task obligatoria de snapshot test que confirme `blueprint/business-rules-index.json` byte-equal antes y después del refactor. La task corre `git stash`, ejecuta `pnpm br:generate` (estado previo), guarda el JSON, restaura, ejecuta de nuevo y compara.

- **[Riesgo]** El hook `.claude/hooks/architecture-checkpoint.ts` referenciado en `HR-MODULES-001` puede no existir realmente (memoria de auto-memory de hace 3 días, podría haberse renombrado o eliminado) → **Mitigación**: durante implementación, verificar la existencia del archivo. Si no existe, `HR-MODULES-001` mantiene `[VERIFICAR]` en el cuerpo y el anchor pattern degrada a "vigilancia manual / grep" sin bloquear el catálogo.

- **[Riesgo]** Convención cross-BC obsoleta en memorias → **Mitigación**: la regla `HR-BRIDGES-001` se ancla a la convención **actual** validada cruzando dos fuentes (`feedback_cross_bc_adapter_location.md` + `openspec/specs/cross-bc-ports/spec.md`). Cualquier memoria que sugiera ubicación en `@app/` queda implícitamente derogada por la HR codificada.

- **[Trade-off]** `_catalog-runtime` (no `_shared/`): elegimos un nombre específico para que el propósito del directorio sea explícito desde el filesystem. Coste: si surgen más utilidades cross-script no relacionadas con catálogos, no encajan ahí.

- **[Trade-off]** `hr:*` pnpm aliases: paralelos a `br:*`. La sigla puede confundirse con "Human Resources" para alguien externo al proyecto, pero internamente la asociación con `br:*` es inmediata.

- **[Riesgo]** El catálogo HR nace con 6 reglas y sin guard activo (la skill viene en S3) → **Mitigación**: el valor del catálogo es **human-readable + searchable** desde el primer merge. La activación como harness es incremental: S3 cierra el bucle de enforcement.

## Migration Plan

No hay migración de datos ni breaking changes en APIs públicas. El despliegue es aditivo:

1. Merge introduce `_catalog-runtime/`, `scripts/harness-rules/`, schema HR, hook extendido y 6 seed rules.
2. El refactor del BR es transparente (snapshot test lo garantiza).
3. `pnpm hr:generate` produce `blueprint/harness-rules-index.json` y `docs/harness-rules/INDEX.md` por primera vez.
4. Rollback: revertir el commit. El BR queda intacto porque su refactor está acoplado al runtime extraído.

## Open Questions

Ninguna que bloquee implementación. Las siguientes se resuelven durante el slice S3 (no este change):

- ¿La skill `harness-rules-guard` se invoca por `auto_invoke` basado en paths del working tree (vía `pnpm hr:check`) o por keywords del prompt?
- ¿Cuál es el formato exacto de inyección de HRs en `/opsx:propose` — análogo al `context` actual del `openspec/config.yaml` para BR, o sección separada en el prompt?
