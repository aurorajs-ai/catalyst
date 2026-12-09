---
id: T-365
title: Añadir una descripción multilínea a las tablas de decisión del motor de reglas
status: Done
assignee: []
created_date: '2026-11-05T10:08:00Z'
updated_date: '2026-11-05T23:45:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:automation
milestone: m-17
dependencies: []
priority: medium
type: enhancement
ordinal: 237001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una tabla de decisión solo tiene nombre; quien la lee en el panel no sabe qué comprueba ni para qué sirve.
Evidencia: en el despliegue de IAG7 (2026-11-05), para explicar qué valida «[EJEMPLO] Proveedor-sociedad» hubo que leer el código de los campos SUPPLIER_EXISTS y SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY; ninguna tabla del motor tiene descripción (blueprint/automation/rules-engine-definition.aurora.yaml).
Hecho cuando: la definición tiene un campo description multilínea opcional que se edita en la estructura de la tabla y se ve en el panel.

Experimento T-351: sigue doc-14 (vía directa con plan; escribir el Implementation Plan antes de la primera delegación).

Test command: pnpm --filter aurora-back test src/@app/automation/

Files to touch:
- blueprint/automation/rules-engine-definition.aurora.yaml
- blueprint/automation/business-rules/rules-engine.md
- backend/src/@app/automation/rules-engine-definition/
- backend/src/@app/automation/shared/
- backend/src/@api/automation/rules-engine-definition/
- backend/src/@api/graphql.ts
- backend/src/database/migrations/
- backend/src/i18n/en/automation.json
- backend/src/i18n/es/automation.json
- frontend/src/app/domains/admin/apps/automation/rules-engine-definition/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/automation/en.json
- frontend/public/i18n/automation/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La definición (AutomationRulesEngineDefinition) tiene un campo description de texto multilínea y opcional, en el YAML, la tabla (migración generada con drizzle-kit) y la API GraphQL y REST
- [x] #2 Guardar la definición escribe la descripción en la misma transacción que la estructura, las filas y las reglas generadas; documentado en BR-AUTOMATION-RULES-ENGINE-013 (mantiene o extiende)
- [x] #3 Cambiar la descripción es un cambio de la parte de estructura y exige el permiso de estructura; documentado en BR-AUTOMATION-RULES-ENGINE-016 (extiende)
- [x] #4 El editor de la estructura de la tabla muestra y edita la descripción con un textarea, con sus textos en es y en
- [x] #5 El panel de la tabla muestra la descripción a quien la consulta, también sin permiso de estructura
- [x] #6 Procesos y reglas de negocio de automation revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## 1. Consulta de catálogos
- Reglas de negocio (automation/rules-engine): BR-AUTOMATION-RULES-ENGINE-013 (guardado en una transacción), -016 (estructura vs filas; hoy enumera «nombre, columnas…»), -012 (las reglas generadas llevan el nombre de la definición; la descripción NO se propaga). Sin contradicción.
- Reglas del harness por ruta: HR-CODEGEN-001 (generados editables, .origin reconcilia), HR-FLOWS-001 (handler compuesto del guardado), HR-PERSISTENCE-001 (delta con Obj.diffAtomic), HR-ACL-001, HR-BARRELS-*. Todas COMPLY; ningún VIOLATE.

## 2. Declaraciones
- Procesos: automation.author-decision-table — mantiene (el objetivo no cambia; se revisa con /processes:check).
- Reglas de negocio: BR-…-016 extiende (la descripción es parte «estructura»: enunciado, caso 1 y referencia a structureChanged); BR-…-013 extiende (la descripción entra en lo que escribe la transacción); BR-…-012 mantiene.
- Reglas del harness: HR-CODEGEN-001 COMPLY (regen con --force y .origin fichero a fichero); HR-FLOWS-001 COMPLY (no hay flujo nuevo); HR-PERSISTENCE-001 COMPLY (el delta del plan existente).

## 3. Diseño
- A (elegido): campo en el YAML (`description`, `type: text`, `nullable: true`), regen `catalyst generate back module --name=automation/rules-engine-definition --force` tras `pnpm cli:build`, reconciliar los .origin por relevancia, `pnpm --filter aurora-back db:generate`. Pro: el YAML sigue siendo la fuente; el siguiente regen no pierde el campo. Contra: .origin del handler del guardado y del input GraphQL a reconciliar a mano.
- B (descartado): editar a mano schema.ts, field-schema, DTO y graphql generados sin regen. Pro: sin .origin. Contra: el YAML y el código divergen; el siguiente regen deja el campo a medias.
- Sin longitud máxima (text): ningún incidente la pide.
- Texto vacío o solo espacios → null en el payload del frontend (draftToSavePayload), para que vaciar el textarea no marque un cambio de estructura falso. El backend guarda lo que recibe.
- Lector: la tarjeta de la tabla (rules-engine-definition-table.component) muestra la descripción en solo lectura, con saltos de línea, sin depender de canEditStructure.
- Tests: backend con `npx vitest run src/@app/automation/` desde backend/ (el comando de la tarea con pnpm --filter corre la suite entera); frontend con `npx ng test --include='src/app/domains/admin/apps/automation/rules-engine-definition/**/*.spec.ts' --watch=false` desde frontend/.

## 4. Pasos (test rojo antes de cada implementación)
1. YAML + regen + reconciliación de .origin + migración drizzle-kit (generado: sin TDD).
2. shared/functions: test rojo en permission-parts ("a changed description counts as structure only", null≡undefined) → structureChanged compara description con sameValue; actualizar su comentario.
3. Test rojo en write-plan (create y update delta con description) y persisted-state → implementación.
4. Save DTO (REST) e input GraphQL del guardado: añadir description; test rojo en el spec del handler (guarda la descripción; sin permiso de estructura y con description cambiada → 403).
5. Frontend data-access: fragmento GraphQL, draft, payload (vacío → null) y definitionDirtyParts; test rojo en derive.spec.
6. Editor: textarea hlmTextarea bajo el nombre, deshabilitado sin canEditStructure; i18n es/en (EditorDescription, EditorDescriptionPlaceholder); test rojo en editor.component.spec.
7. Tabla del panel: descripción visible para el lector; test rojo en table.component.spec.
8. Documentación: BR-016 y BR-013 con business-rules-guard (+ índice), CONTEXT.md (Decision tables, Admin panel), manual es/en de rules-engine-definition (texto de permisos). /processes:check y /business-rules:check.
9. Gates: judgment-day (1 juez, veredicto doble defectos + conformidad; toca autorización → 2 jueces), /code-review medium, /security-review (toca el cableado de permisos).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios (PR #651)

- #1 YAML `blueprint/automation/rules-engine-definition.aurora.yaml:49`; migración `backend/src/database/migrations/drizzle/20261105224016_automation-rules-engine-definition-description/migration.sql`; GraphQL `automation-rules-engine-definition.graphql:25,84`; REST `automation-save-rules-engine-definition.dto.ts:106-113`.
- #2 `automation-rules-engine-write-plan.function.ts:125,131`, dentro de la transacción del handler del guardado; documentado en BR-AUTOMATION-RULES-ENGINE-030, que extiende BR-013 (enlace en BR-013).
- #3 `automation-rules-engine-definition-permission-parts.function.ts:51` (`structureChanged`); 403 con solo el permiso de filas en el spec del handler; documentado en BR-030, que extiende BR-016 (enlace en BR-016).
- #4 `rules-engine-definition-editor.component.ts:119-134` (hlmTextarea, deshabilitado sin canEditStructure); i18n `EditorDescription` y `EditorDescriptionPlaceholder` en `frontend/public/i18n/automation/{en,es}.json:212-213`.
- #5 `rules-engine-definition-table.component.ts:110-116`, sin puerta de permiso; spec de la tabla con un lector sin permisos.
- #6 /processes:check: sin cambios de pasos; BR-030 añadida a `rules:` de `automation.author-decision-table`. /business-rules:check: actualizados BR-AUTOMATION-RULES-ENGINE-030 (nueva), -013 y -016 (solo enlaces); br:validate 0 errores y 0 avisos.
- DoD #1: `npx vitest run src/@app/automation/` (402) y el `ng test` acotado (260) en verde. La suite completa del backend tiene 1 fallo que ya existe en main (`aurora-field-schemas.spec.ts`, commit 4ae7366e2), fuera del alcance.
- DoD #2: Prettier y hr:lint-barrels limpios en el diff.

## Experimento T-351 (doc-14)

- Plan escrito antes de la primera delegación.
- Ronda 1 de judgment-day (2 jueces): 0 hallazgos graves (BLOCKER/CRITICAL) verificados; 1 WARNING real verificado (el caso 3 de BR-030 no coincidía con el plan de escritura; solo se corrigió texto); 1 WARNING teórico pasado a INFO.
- Ronda 2 (re-juicio, 1 juez): 0 hallazgos; APPROVED.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea; sesión interactiva con el usuario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #651
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-05T23:45:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
