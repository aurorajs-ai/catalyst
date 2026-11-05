---
id: T-365
title: Añadir una descripción multilínea a las tablas de decisión del motor de reglas
status: In Progress
assignee: []
created_date: '2026-11-05T10:08:00Z'
updated_date: '2026-11-05T22:32:00Z'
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
Evidencia: en el despliegue de ACME (2026-11-05), para explicar qué valida «[EJEMPLO] Proveedor-sociedad» hubo que leer el código de los campos SUPPLIER_EXISTS y SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY; ninguna tabla del motor tiene descripción (cliter/automation/rules-engine-definition.aurora.yaml).
Hecho cuando: la definición tiene un campo description multilínea opcional que se edita en la estructura de la tabla y se ve en el panel.

Experimento T-351: sigue doc-14 (vía directa con plan; escribir el Implementation Plan antes de la primera delegación).

Test command: pnpm --filter aurora-back test src/@app/automation/

Files to touch:
- cliter/automation/rules-engine-definition.aurora.yaml
- cliter/automation/business-rules/rules-engine.md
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
- [ ] #1 La definición (AutomationRulesEngineDefinition) tiene un campo description de texto multilínea y opcional, en el YAML, la tabla (migración generada con drizzle-kit) y la API GraphQL y REST
- [ ] #2 Guardar la definición escribe la descripción en la misma transacción que la estructura, las filas y las reglas generadas; documentado en BR-AUTOMATION-RULES-ENGINE-013 (mantiene o extiende)
- [ ] #3 Cambiar la descripción es un cambio de la parte de estructura y exige el permiso de estructura; documentado en BR-AUTOMATION-RULES-ENGINE-016 (extiende)
- [ ] #4 El editor de la estructura de la tabla muestra y edita la descripción con un textarea, con sus textos en es y en
- [ ] #5 El panel de la tabla muestra la descripción a quien la consulta, también sin permiso de estructura
- [ ] #6 Procesos y reglas de negocio de automation revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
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
