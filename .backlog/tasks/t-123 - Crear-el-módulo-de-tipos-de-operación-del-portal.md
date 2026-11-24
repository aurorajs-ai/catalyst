---
id: T-123
title: Crear el módulo de tipos de operación del portal
status: Done
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-21 21:09'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F6) exige un maestro de tipos de operación (nacional, intracomunitaria, extracomunitaria) que decide qué impuestos son elegibles en una factura. El portal no tiene ningún módulo para ello.
Evidencia: mapa de huecos del 2026-09-18, ningún YAML de blueprint/ modela tipos de operación; PRD sección 2, F6.
Hecho cuando: el módulo existe generado desde su YAML, con listado, detalle y API CRUD, y su migración.

Test command: pnpm --filter aurora-back test -- business-partner-portal/operation-type

Files to touch:
- blueprint/business-partner-portal/operation-type.aurora.yaml
- backend/src/@app/business-partner-portal/operation-type/
- backend/src/@api/business-partner-portal/operation-type/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@app/business-partner-portal/index.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El YAML declara código, nombre, descripción y flag de activo, validado con la skill catalyst-schema
- [x] #2 catalyst generate emite backend y frontend del módulo sin ficheros .origin pendientes
- [x] #3 La migración de la tabla está generada y pnpm db:check pasa
- [x] #4 El módulo aparece en el menú del portal con sus claves i18n en español e inglés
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
Path directo, tier medio. 1) Escribir operation-type.aurora.yaml con id, rowId, code unico, name, description, isActive y auditoria, con CRUD completo sin excluir update ni delete. 2) Compilar el CLI con pnpm cli:build y ejecutar catalyst generate back y front para el modulo. 3) Reconciliar ficheros .origin uno a uno y revertir cambios ajenos en seed, navigation e icons. 4) Generar la migracion con drizzle y ejecutar pnpm db:check. 5) Revisar claves i18n es y en y la entrada de menu. 6) Ejecutar el test declarado y una revision con un juez ciego.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia. AC1: operation-type.aurora.yaml declara code unico, name, description e isActive, validado contra las reglas de catalyst-schema por dos jueces ciegos. AC2: catalyst generate back y front terminaron sin errores y catalyst origin list devolvio No origin files found; el glob de ficheros origin da cero. AC3: migracion 20260921172510_add-business-partner-portal-operation-type generada y pnpm db:check dice Sin drift. AC4: entrada de menu OperationTypes con permiso businessPartnerPortal.operationType.access y claves es y en en navigation y business-partner-portal. Test declarado: 244 ficheros y 2157 tests pasan; el separador de doble guion hace que el filtro no aplique y corre toda la suite, y el generador no emite specs para este modulo. Cambio fuera de la lista de ficheros: aurora-field-schemas.spec.ts sube el conteo de agregados de 60 a 61 y aurora-field-schemas.ts registra el agregado, ambos mecanicos. Dos jueces ciegos (frontera de autorizacion y de datos). Hallazgo verificado y corregido: el formulario generado sembraba isActive en false pese a defaultValue true en el YAML; editado a true en operation-type-form.component.ts. Hallazgo refutado como preexistente: tres entradas de navegacion sin ruta (partner-contact y las dos position) ya estaban en HEAD, el diff solo anade OperationTypes. BLOQUEO VERIFICADO SIN RESOLVER: frontend/src/app/aurora.types.ts esta versionado y no contiene ningun tipo OperationType, por lo que los siete ficheros frontend del modulo no compilan con tsc ni con ng test hasta regenerarlo con pnpm front:graphql:types; ese comando esta denegado en este carril y no lo he rodeado. Espejo del packager: el cierre del despachador ejecuta publish.mjs; aqui esta denegado. No he ejecutado security-review: el diff anade seis permisos generados en el seed y 18 endpoints con Auth segun el juez A, sin endpoint publico.

Cierre supervisado 2026-09-21. Regenerado frontend/src/app/aurora.types.ts con pnpm front:graphql:types en el commit df5ca8b4c: tsc del frontend pasa de 25 errores a 0. aurora-field-schemas.spec.ts pasa 7 de 7. hr:lint-barrels sin violaciones. Prettier pasa en el diff salvo graphql.ts y aurora.types.ts, que son salida de codegen y ya fallan en main. security-review sin hallazgos: 18 endpoints con Auth y permisos de este modulo, 6 permisos con roleIds vacio, sin SQL crudo, hasTenant false. Las rutas de packages/cli/dist del aviso son salida ignorada por git y no estan en el commit. PR 274 a main.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (needs-guidance)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-123/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-21 17:45
---
needs-guidance
**T-123 no está terminada.** El módulo `operation-type` está generado y verificado, pero el frontend no compila hasta que se regenere `frontend/src/app/aurora.types.ts`.

`aurora.types.ts` está versionado y no contiene ningún tipo `OperationType`. Sin regenerarlo, `tsc` y `ng test` fallan en los 7 ficheros frontend nuevos, y `ng build` sí se cura solo por su hook `prebuild`. El comando que lo arregla, `pnpm front:graphql:types`, está denegado en este carril y no lo he rodeado.

**Lo que sí está hecho y comprobado por mí**
- **YAML:** declara `code` único, `name`, `description` e `isActive`, con update y delete sin excluir. Añadí una fila en `CONTEXT.md`.
- **Generación:** backend y frontend generados y `catalyst origin list` sin ficheros `.origin` pendientes.
- **Migración:** `20260921172510_add-business-partner-portal-operation-type`; `pnpm db:check` dice "Sin drift".
- **Menú e i18n:** entrada `OperationTypes` en el menú con claves en español e inglés.
- **Test declarado:** pasan 244 ficheros y 2157 tests. Con el `--` el filtro no aplica, así que corre toda la suite, y el generador no emite specs para este módulo.
- **Fuera de la lista de ficheros:** `aurora-field-schemas.ts` y su spec (el conteo sube de 60 a 61 agregados). Son cambios mecánicos.
- **Revisión:** dos jueces ciegos, porque hay migración y permisos. Un hallazgo real corregido: el formulario generado creaba los registros con `isActive` en `false` pese a `defaultValue: true`; lo dejé en `true`. Las tres entradas de menú sin ruta ya estaban antes de este cambio y no las toco.
- **Tablero:** los 4 criterios están ticados y las notas llevan la evidencia. Solo `operation-type.aurora.yaml` (fichero nuevo) tiene un `code` marcado como único y obligatorio, y su clave se genera como `bpp_operation_type_code`.

**No hecho**
- No ejecuté 

(pregunta truncada; ver el log del intento)
Rama: task/T-123
Log: .backlog/.dispatch/T-123/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): packages/cli/dist/ai/adapters/base.adapter.d.ts, packages/cli/dist/ai/adapters/base.adapter.js, packages/cli/dist/ai/adapters/claude.adapter.d.ts, packages/cli/dist/ai/adapters/claude.adapter.js, packages/cli/dist/ai/adapters/codex.adapter.d.ts, packages/cli/dist/ai/adapters/codex.adapter.js, packages/cli/dist/ai/adapters/copilot.adapter.d.ts, packages/cli/dist/ai/adapters/copilot.adapter.js, packages/cli/dist/ai/adapters/gemini.adapter.d.ts, packages/cli/dist/ai/adapters/gemini.adapter.js, packages/cli/dist/ai/adapters/inquirer-prompt.adapter.d.ts, packages/cli/dist/ai/adapters/inquirer-prompt.adapter.js, packages/cli/dist/ai/adapters/opencode.adapter.d.ts, packages/cli/dist/ai/adapters/opencode.adapter.js, packages/cli/dist/ai/domain/composer.d.ts, packages/cli/dist/ai/domain/composer.js, packages/cli/dist/ai/domain/reader.d.ts, packages/cli/dist/ai/domain/reader.js, packages/cli/dist/ai/domain/skills-indexer.d.ts, packages/cli/dist/ai/domain/skills-indexer.js, packages/cli/dist/ai/domain/skills-scanner.d.ts, packages/cli/dist/ai/domain/skills-scanner.js, packages/cli/dist/ai/domain/templates.d.ts, packages/cli/dist/ai/domain/templates.js, packages/cli/dist/ai/domain/types.d.ts, packages/cli/dist/ai/domain/types.js, packages/cli/dist/ai/factories/provider.factory.d.ts, packages/cli/dist/ai/factories/provider.factory.js, packages/cli/dist/ai/ports/generator.port.d.ts, packages/cli/dist/ai/ports/generator.port.js, packages/cli/dist/ai/ports/prompt.port.d.ts, packages/cli/dist/ai/ports/prompt.port.js, packages/cli/dist/ai/services/ai-setup.service.d.ts, packages/cli/dist/ai/services/ai-setup.service.js, packages/cli/dist/commands/add/index.d.ts, packages/cli/dist/commands/add/index.js, packages/cli/dist/commands/ai/setup.d.ts, packages/cli/dist/commands/ai/setup.js, packages/cli/dist/commands/deploy/index.d.ts, packages/cli/dist/commands/deploy/index.js (y 3218 más)
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-21 21:09
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
