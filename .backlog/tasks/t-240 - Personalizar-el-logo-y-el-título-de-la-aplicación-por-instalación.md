---
id: T-240
title: Personalizar el logo y el título de la aplicación por instalación
status: Done
assignee: []
created_date: '2026-10-03 17:59'
updated_date: '2026-10-20 20:46'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:layout'
dependencies: []
priority: medium
type: feature
ordinal: 111001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una instalación para un cliente no puede poner su logo ni su nombre. La cabecera de la barra lateral tiene fijos un icono y los textos «Aurora» / «Catalyst», y la pestaña del navegador dice «Frontend» con el favicon por defecto.

Evidencia: frontend/src/app/domains/admin/layout/sidebar/app-sidebar.ts:33-40 (icono lucideCommand y textos fijos); frontend/src/index.html:5 (<title>Frontend</title>). El selector de paleta ya se oculta con environment.appearance.themeSelector (false en environment.prod.ts:25).

Hecho cuando: cada instalación declara en su environment el nombre, el subtítulo y el logo, y la barra lateral y la pestaña del navegador los muestran.

Enfoque inicial (a confirmar al empezar): ampliar el bloque appearance que ya existe con brand { name, subtitle?, logo? }; el logo vive en public/assets/brand/. Descartado de momento: guardarlo en el key-value del BC tools (parpadeo al cargar y una petición más antes de pintar).

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/layout/**/*.spec.ts --watch=false
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El environment declara appearance.brand con nombre, subtítulo opcional y logo opcional
- [x] #2 La cabecera de la barra lateral muestra el logo y los textos de appearance.brand; sin logo se mantiene el icono actual
- [x] #3 El título de la pestaña del navegador usa el nombre de appearance.brand
- [x] #4 El selector de paleta sigue controlado por appearance.themeSelector
- [x] #5 La pestaña del navegador usa el favicon de appearance.brand.favicon; sin favicon se mantiene favicon.ico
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
## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #503
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 20:22
---
Evidencia de los criterios (rama task/T-240, commit 1e06a9a38):

- #1: `frontend/src/environments/environment.type.ts:102-111` declara `appearance.brand { name; subtitle?; logo?; favicon? }`, obligatorio dentro de `appearance`; los cinco `environment*.ts` declaran `{ name: 'Aurora', subtitle: 'Catalyst' }`.
- #2: `app-sidebar.ts:31-56`: logo con `NgOptimizedImage` y `alt=""` (axe `image-redundant-alt`); sin logo, la caja `lucideCommand` de antes; subtítulo solo si se declara. Tests en `app-sidebar.spec.ts` (bloque «brand header»).
- #3: `app/apply-brand.ts` pone `Title.setTitle(brand.name)`; registrado con `provideAppInitializer` en `app.config.ts`. `index.html` pasa de «Frontend» a «Aurora» como valor previo al arranque.
- #4: `site-header.ts:275` sin cambios (`appearance.themeSelector`).
- #5: `apply-brand.ts` cambia el `href` de `link[rel=icon]` solo si hay `brand.favicon`; sin él queda `favicon.ico`. Tests en `apply-brand.spec.ts`.

DoD: tests acotados 53/53 en verde; `tsc -p tsconfig.app.json` limpio; Prettier aplicado. `pnpm hr:lint-barrels` sale con 2 por violaciones HR-BARRELS-005 previas en `backend/` (business-partner-portal), ninguna en los ficheros de este cambio.

Verificación: judgment-day (un juez) + `/code-review medium`; dos hallazgos verificados (alt redundante, `NgOptimizedImage`) corregidos y re-juzgados: APPROVED.
---

created: 2026-10-20 20:27
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/503 (rama task/T-240).
---

created: 2026-10-20 20:46
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
