---
id: T-481
title: >-
  El selector de partner de la forma de pago carga los partners por páginas y no
  bloquea el formulario
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-09T18:04:13Z'
updated_date: '2026-12-10T08:06:13Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-11
dependencies:
  - T-360
references:
  - T-360
  - https://github.com/aurorajs-ai/catalyst/pull/835
priority: high
type: bug
ordinal: 354001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al abrir el selector de Partner del formulario de forma de pago del partner, la pantalla se bloquea y no aparece ningún partner. Nadie puede crear ni editar una forma de pago.

Evidencia: medido el 2026-12-09 en `main` (http://localhost:4200/business-partner-portal/partner-payment-method/new) y en el worktree de T-360. `blueprint/business-partner-portal/partner-payment-method.module.yaml` declara `businessPartnerId` con `widget.type: search-select`: un widget síncrono que carga todo el conjunto con `queryGet`, sin paginación. La base compartida tiene 37.752 partners. El filtro `businessPartner` de la lista, que es asíncrono y paginado, funciona con el mismo volumen.

Hecho cuando: el selector abre al instante, busca y carga más partners por páginas, y muestra «Razón social (NIF)» (la etiqueta de T-360).

Depende de T-360: la etiqueta `{tenant.name} ({tin})` y el envío de `relations` en el selector asíncrono llegan con ese change.

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/async-search-select/**/*.spec.ts --watch=false

Files to touch:
- blueprint/business-partner-portal/partner-payment-method.module.yaml
- blueprint/business-partner-portal/.locks/front/partner-payment-method.lock.json
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-payment-method/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 partner-payment-method.module.yaml declara businessPartnerId con widget async-search-select y el módulo se regenera con los .origin conciliados uno a uno
- [x] #2 En el navegador, con los 37.752 partners de la base compartida, el selector abre sin bloquear la pantalla, en alta y en edición
- [x] #3 La búsqueda y «cargar más» del selector devuelven partners con la etiqueta «Razón social (NIF)» y sin error 400
- [x] #4 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #5 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencia de los criterios (2026-12-10, worktree T-481, app en localhost:4291 contra la base compartida):
- #1: YAML línea 45 `async-search-select`; regenerado con el CLI; ningún `.origin` restante. Rechazada la deriva ajena al cambio: `tinKeys` en graphql, dos `data-tour` y `w-40`.
- #2: alta abre al instante. Edición de un registro de prueba (creado y borrado después): el partner vinculado aparece con su etiqueta y marcado en la primera página.
- #3: búsqueda «zenit vigo» → «HOTEL ZENIT VIGO ZENIT VIGO (E81381113)»; scroll carga más páginas (30 opciones con NIF); todas las peticiones GraphQL 200.
- #4: `pnpm processes:validate` OK (9 ficheros), proceso con la pantalla como paso opcional sin cambio de flujo → sin cambios. `br:check --branch task/T-481` señala BR-BPP-PARTNER-PAYMENT-METHOD-001 (datos bancarios cifrados): el diff no toca esos campos → sin cambios.
- #5: capítulo `partner-payment-method` (es/en): el paso «En Partner, elige al partner» y la etiqueta «nombre legal (NIF/CIF)» siguen siendo ciertos → sin cambios.
- Verificación: juez ciego (conformidad 3/3, sin defectos) + `/code-review medium` (1 hallazgo: la etiqueta se perdería tras una búsqueda; refutado en el navegador, el combobox conserva la opción seleccionada). tsc 0, spec async-search-select 10/10, Prettier OK.

## Registro de ejecución

- **Modo:** supervisada — regeneración con .origin conciliados a mano y verificación en navegador con sesión del usuario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra (inicio de sesión en la app para la prueba en navegador)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #835
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-10T08:06:13Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
