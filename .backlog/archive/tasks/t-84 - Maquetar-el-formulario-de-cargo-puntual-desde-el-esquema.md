---
id: T-84
title: Maquetar el formulario de cargo puntual desde el esquema
status: Done
assignee: []
created_date: '2026-09-14 11:37'
updated_date: '2026-09-14 12:33'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
references:
  - T-80
  - T-74
  - T-73
  - T-51
  - T-39
  - 'http://localhost:4200/biller/charge'
priority: medium
type: enhancement
ordinal: 16500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Maquetar el formulario de cargo puntual con la skill `catalyst-form-composer-auditor` (frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md), declarando el resultado en el esquema y regenerando. Misma serie que T-39, T-51, T-73, T-74 y T-80: el maquetado vive en el YAML, nunca en una edición a mano del componente generado.

Problema: `blueprint/biller/charge.aurora.yaml` no declara `widget.group`, `widget.span` ni `widget.detailSort` en ninguna propiedad. Los cinco campos del dialog salen planos, con los anchos del fallback, y la primera fila queda corta. Pantalla: http://localhost:4200/biller/charge (alta y edición en dialog).

Evidencia (medida el 2026-09-14 en `frontend/src/app/domains/admin/apps/biller/charge/features/charge-form.component.ts`, clases `md:col-span-*`): customerId 4, deviceId 4, concept 12, amount 4, chargedAt 8. Las filas resuelven a 8, 12 y 12: la primera deja cuatro columnas vacías, y `chargedAt` llega a 8 solo porque `applyAutoExpand` lo ensancha. `billedAt` es `readonly` y no aparece en el formulario; debe seguir fuera. Verifica estas cifras antes de cambiar nada.

Contexto de dominio: un cargo es un importe manual que un operador emite contra un cliente y, opcionalmente, uno de sus dispositivos. `chargedAt` decide qué periodo lo factura. El agrupado debe separar a quién se cobra (cliente, dispositivo) de qué se cobra (concepto, importe, fecha). El módulo sigue en `detailMode: dialog`.

Reglas de maquetado (filas que cierran en 12, `detailSort` global y contiguo por grupo, títulos de grupo sin colisión con etiquetas de campo) y mecánica de regeneración (`pnpm cli:build`, luego `node packages/cli/bin/run.js generate front module --name=biller/charge --force`, revisar `git status` de `biller-icons.providers.ts`/`biller.navigation.ts` y `catalyst origin list`): las mismas que describe T-80.

Hecho cuando: el formulario de cargo abre agrupado y sin filas cortas, y todo el maquetado está declarado en el esquema.

Test command: pnpm --filter aurora-front test

Files to touch:
- blueprint/biller/charge.aurora.yaml
- frontend/src/app/domains/admin/apps/biller/charge/
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 charge.aurora.yaml declara widget.group, detailSort y span en cada campo visible del formulario, y ninguna propiedad de maquetado queda escrita a mano en el componente
- [x] #2 Cada fila del formulario regenerado cierra en 12 exactos: applyAutoExpand no ensancha ningún campo respecto a lo declarado (hoy la primera fila resuelve a 8)
- [x] #3 Cliente y dispositivo forman un grupo titulado distinto del de concepto, importe y fecha del cargo
- [x] #4 billedAt sigue fuera del formulario de alta y edición
- [x] #5 Los títulos de grupo están traducidos en frontend/public/i18n/biller/es.json y en.json, y ninguno colisiona con la etiqueta de un campo del módulo
- [x] #6 Una regeneración limpia reproduce el maquetado byte a byte: no queda ninguna edición a mano en charge-form.component.ts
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
1) Leer skill catalyst-form-composer-auditor y un ejemplo previo de la serie (T-80/T-73) para el patrón de widget.group/span/detailSort. 2) Declarar el maquetado en blueprint/biller/charge.aurora.yaml: grupo cliente+dispositivo, grupo concepto+importe+fecha, filas a 12. 3) pnpm cli:build + generate front module biller/charge --force. 4) Revisar git status (icons/navigation providers) y catalyst origin list. 5) Traducir títulos de grupo en i18n es/en sin colisión. 6) Test pnpm --filter aurora-front test. 7) Code-review con checklist de conformidad (path:direct, Medium) en contexto fresco. 8) Marcar los 6 AC con evidencia.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Maquetado declarado en blueprint/biller/charge.aurora.yaml: customerId/deviceId -> group: identification (span 6, detailSort 1-2), concept/amount/chargedAt -> group: detail (span 12/6/6, detailSort 3-5). detailSort es una secuencia ascendente única (1-5), sin reinicio por grupo.

AC1: los 5 campos visibles llevan widget.group/span/detailSort en el YAML (líneas 41-43, 58-60, 67-69, 78-80, 86-88). El componente coincide byte a byte con lo que emite form-body.eta para esos campos (ver AC6).

AC2: filas resultantes 6+6=12, 12 (fila propia), 6+6=12. applyAutoExpand (property-width.ts) no ensancha nada porque cada contenedor cierra exacto. Clases finales en charge-form.component.ts:45,70,90,112,136 (md:col-span-6,6,12,6,6).

AC3: grupo "identification" (cliente+dispositivo) con título propio (componente línea 44) distinto de "detail" (concepto+importe+fecha, línea 89), con hlm-field-separator entre ambos (línea 88).

AC4: billedAt no lleva bloque widget y sigue con readOnly:true sin tocar; no aparece en charge-form.component.ts.

AC5: es.json y en.json añaden "Identification"/"Detail" bajo la clave "charge" (líneas 150-151 en ambos). Revisadas las 14 claves restantes de biller.charge.* en ambos idiomas: ninguna colisiona.

AC6: reconciliación .origin siguiendo catalyst-cli/references/origin-conciliation.md - el regen (pnpm cli:build + generate front module --name=biller/charge --force) produjo un .origin con TRES tipos de hunk: (a) el maquetado pedido -> aceptado a mano; (b) un input `transportMode` de una feature no relacionada (drift de plantilla) -> rechazado, no incorporado; (c) la personalización preexistente `filteredDeviceOptions`/effect() (#region AI customizations, ajena a esta tarea) -> preservada intacta. Verificado con una SEGUNDA regeneración: el .origin resultante ya no contiene NINGUN hunk de maquetado, solo (b) y (c) - confirma que el maquetado quedó 100% alineado con lo que el esquema genera. `catalyst origin reject` aplicado ambas veces; `catalyst origin list` -> "No origin files found" al cerrar.

Verificación: pnpm --filter aurora-front test -> 169 archivos, 1930 tests, todos en verde (dos ejecuciones, antes y después del segundo regen). Revisión en contexto limpio con checklist de conformidad: 6/6 criterios CUMPLE, 0 defectos. No se toca superficie de seguridad (sin auth/iam/secrets/endpoints/uploads/queries/crypto) -> no aplica /security-review.

Nota fuera de alcance (no bloqueante, no tocado: Solution mode no toca packages/cli/): blueprint/biller/.locks/front/charge.lock.json guarda el hash de integridad de la propuesta fresca del generador (incluyendo el hunk `transportMode` rechazado), no el del fichero final tras la reconciliación a mano. Es un comportamiento existente del generador (actualiza el lock aunque escriba en .origin en vez de sobre el fichero), no algo introducido por esta tarea. Efecto: el próximo regen de este módulo volverá a proponer un .origin con los mismos hunks (b) y (c) ya vistos, que se rechazan de nuevo con el mismo criterio.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-84/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 12:18
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/197
---

created: 2026-09-14 12:33
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
