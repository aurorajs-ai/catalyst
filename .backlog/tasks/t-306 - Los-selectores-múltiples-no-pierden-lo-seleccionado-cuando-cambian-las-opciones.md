---
id: T-306
title: >-
  Los selectores múltiples no pierden lo seleccionado cuando cambian las
  opciones
status: Done
assignee: []
created_date: '2026-10-21 09:48'
updated_date: '2026-10-22 14:12'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:aurora'
milestone: m-11
dependencies: []
priority: high
type: bug
ordinal: 177001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los selectores múltiples de @aurora calculan lo seleccionado a partir de las opciones actuales y no recuerdan las etiquetas de lo ya elegido. Un valor que no está en las opciones no se pinta, y al añadir o quitar otro se borra del valor sin aviso. En el asíncrono pasa en cada búsqueda; en el síncrono, cuando hay más filas que el límite de opciones.

Evidencia: medido el 2026-10-21 con un test temporal sobre async-multiple-search-select: tras una búsqueda sin el valor elegido, selectedOptions queda [] y elegir otra opción deja el valor en ["c"] en vez de ["a","c"]. Caso real: formulario de cuentas con 4156 tenants y límite de 1000 opciones; una cuenta con 17 tenants directos muestra 1 (multiple-search-select.component.ts:104-107 y :126-128).

Hecho cuando: un valor seleccionado nunca desaparece del chip ni del valor por cambiar las opciones, y el contrato de generación (.eta) refleja cómo llegan las etiquetas de lo ya seleccionado. El diseño se decide en /opsx:explore; incluye un cambio del contrato de generación, que necesita consentimiento explícito.

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/**/*multiple-search-select*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/components/async-multiple-search-select/
- frontend/src/@aurora/components/multiple-search-select/
- packages/cli/src/templates/codegen/partials/relationships/async-multiple-search-select.eta
- packages/cli/src/templates/codegen/partials/relationships/multiple-search-select.eta
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un valor seleccionado sigue visible en el grupo «Opciones seleccionadas» y en el disparador aunque no esté en las opciones actuales (async y sync)
- [x] #2 Añadir o quitar una opción conserva en el valor todos los ids ya seleccionados que no están en las opciones actuales
- [x] #3 Las etiquetas de los valores iniciales llegan al componente por el mecanismo decidido en /opsx:explore
- [x] #4 Las plantillas .eta de los dos selectores emiten ese mecanismo, con consentimiento explícito del cambio de contrato
- [x] #5 Los tests del componente reproducen la medición del 2026-10-21 (búsqueda sin el valor elegido) y pasan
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

- **Modo:** supervisada — etiqueta mode:supervised; cambio del contrato de generación con consentimiento del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 7 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 5 — tipo: otra
- **Fallos de entorno:** red — @types/mjml roto en el registro npm rompe Scaffold build check (T-309)
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #514
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-21 12:06
---
2026-10-21: CA #1 reformulado con el propietario en /opsx:explore. El diseño aprobado sigue al legacy (disparador con etiquetas separadas por comas y grupo «Opciones seleccionadas»), sin chips de Spartan. Change OpenSpec: multi-select-keeps-selected-options.
---

created: 2026-10-22 09:01
---
Evidencia de los criterios (2026-10-22, change OpenSpec multi-select-keeps-selected-options).
CA1: el grupo «Opciones seleccionadas» y el disparador muestran los valores fuera de las opciones (tests 'keeps a selected id outside the options' y 'shows values that are not in the first page'); medido en Chrome con la cuenta de 17 tenants (17 en disparador y grupo).
CA2: añadir o quitar conserva los ids fuera de las opciones (helper toggleSelectedId; tests de reproducción ['a','c']; account-form: 17 + 1 = 18 ids; en Chrome guardar y recargar conserva 18).
CA3: entrada selected: Option[] con los objetos de la relación del detalle (initial()?.<rel> | toOptions) en cuentas (tenants, roles) y clientes OAuth (applications).
CA4: las dos .eta emiten [selected] solo en many-to-many (tests dialog-m2m-widgets y relational-widget-without-relationship); consentimiento del cambio de contrato dado por el propietario en /opsx:explore.
CA5: tests 'reproduces the 2026-10-21 measurement' en los dos componentes, en verde.
Puertas: SPEC CONFORMITY sin ausencias; revisión de seguridad sin hallazgos; judgment-day con dos jueces, APROBADO tras 5 rondas (teclado, scroll, aria y búsqueda al cerrar corregidos); revisión acotada del pulido (botón de borrar, márgenes) corregida.
DoD: 317 tests de componentes, helper e IAM account; 728 con los consumidores; pnpm cli:test 4929; test:packager 363; Prettier limpio; hr:lint-barrels sin fallos en el diff (7 previos en main).
---

created: 2026-10-22 09:02
---
PR abierta a main: https://github.com/avvale/aurora-catalyst/pull/514 (rama task/T-306, commit e85657936).
---

created: 2026-10-22 10:54
---
Scaffold build check de la PR #514 falla por una causa externa al diff: @types/mjml@4.18.0 pide @types/mjml-core ~4.18, que no existe. Lo arregla T-309; después basta con relanzar el job.
---

created: 2026-10-22 14:12
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
