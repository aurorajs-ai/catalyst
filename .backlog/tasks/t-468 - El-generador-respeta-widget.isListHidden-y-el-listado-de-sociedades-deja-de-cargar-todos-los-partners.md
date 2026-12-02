---
id: T-468
title: >-
  El generador respeta widget.isListHidden y el listado de sociedades deja de
  cargar todos los partners
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-01T23:55:53Z'
updated_date: '2026-12-02T08:08:29Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:framework
  - bc:business-partner-portal
milestone: m-21
dependencies: []
priority: high
type: bug
ordinal: 341001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el listado de sociedades (`/business-partner-portal/legal-entity`) pide la relación many-to-many `businessPartners` de cada fila; la respuesta pesa 25,6 MB para 10 filas (~60 000 partners) y la tabla tarda en aparecer.
Evidencia: medido en Chrome el 2026-12-02 — consulta `BusinessPartnerPortalPaginateLegalEntities` sin relaciones 8 KB/14 ms, solo con `businessPartners` 25 MB/408 ms (partners por fila: 347…37 741). Origen: la plantilla de columnas emite siempre una columna por cada m2m (`columns.ts.eta`) y `getRelationsNode` la convierte en carga de la relación; `widget.isListHidden` existe en el JSON Schema (`aurora-2.0.json`) y en `model.ts`, pero ninguna plantilla la lee.
Hecho cuando: `getGridFieldsProperties` excluye las propiedades con `widget.isListHidden: true`, `businessPartners` de legal-entity lo declara y la consulta del listado vuelve a pesar KB.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/generator/domain/property-filters.ts
- packages/cli/test/generator/domain/
- blueprint/business-partner-portal/legal-entity.module.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
- .claude/skills/catalyst-schema/
- packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 getGridFieldsProperties excluye las propiedades con widget.isListHidden: true (test que falla sin el filtro)
- [x] #2 legal-entity.module.yaml declara isListHidden: true en businessPartners y el módulo regenerado no emite la columna businessPartners.tin ni la relación en la consulta del listado
- [x] #3 Medido en el navegador: la consulta del listado de sociedades baja de 25 MB a decenas de KB
- [x] #4 La skill catalyst-schema documenta widget.isListHidden (raíz y copia de plantilla)
- [x] #5 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #6 Procesos y reglas de negocio de framework revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #7 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #8 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: list-hidden-property.test.ts 6 passing; sin el filtro, 2 failing (comprobado 2026-12-02). AC2: legal-entity.columns.ts regenerado sin la columna businessPartners.tin; la consulta del listado ya no pide businessPartners en relations. AC3: medido en Chrome (app del worktree, :4263) el 2026-12-02 — BusinessPartnerPortalPaginateLegalEntities 15,5 KB para 10 filas, antes 25,6 MB. AC4: sección widget.isListHidden en front-presentation.md (raíz y copia de plantilla, idénticas); aclara que una m2m con widget de selección sigue cargándose en el listado.

AC5 business-partner-portal — sin cambios: br:check marca BR-BPP-LEGAL-ENTITY-001..004 por ruta; solo 004 está activa (elegibilidad de ingesta) y quitar una columna del listado no la toca. processes:validate y manual:compile en verde; ningún proceso pasa por la columna retirada. AC6 framework — sin cambios: ninguna regla ni proceso cubre packages/cli. AC8 manual — sin cambios: el capítulo legal-entity (es/en) no describe las columnas del listado; la pestaña Partners del formulario sigue igual.

AC7 documentación técnica — sin cambios: el sitio de docs no tiene una referencia de las claves de widget (solo nombra isDetailHidden de pasada en implement-grid-elements-manager); isListHidden ya está en el JSON Schema aurora-2.0.json y ahora la documenta la skill catalyst-schema (front-presentation.md).

PR #812 abierta a main.

## Registro de ejecución

- **Modo:** supervisada — cambio en packages/cli con medición en navegador que pedía login humano
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day + code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra (elección de vía, milestone y aprobación de correcciones de texto)
- **Fallos de entorno:** otro — el navegador de medición se reinició y perdió la sesión
- **Tiempo de ciclo:** 8h 12m (2026-12-01 23:55 → 2026-12-02 08:07, creación → merge)
- **Fuente:** PR #812
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-02T08:08:29Z

---

PR mergeado: tarea completada.

---

created: 2026-12-02T08:08:29Z

---

rama task/T-468 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---
<!-- COMMENTS:END -->
