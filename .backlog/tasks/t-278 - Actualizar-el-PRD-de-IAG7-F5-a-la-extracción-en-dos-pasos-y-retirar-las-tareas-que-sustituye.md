---
id: T-278
title: >-
  Actualizar el PRD de IAG7 (F5) a la extracción en dos pasos y retirar las
  tareas que sustituye
status: Done
assignee: []
created_date: '2026-10-15 11:00'
updated_date: '2026-10-25 22:51'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-12 -
    PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: docs
ordinal: 147001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD de IAG7 (F5) describe el localizador y el código de agencia como una extensión con código propio del cliente, que corre antes de la identificación. El diseño acordado los convierte en datos de perfil de un paso 2 que corre después de la identificación.
Evidencia: PRD doc-12 (decisiones 2 y 8); PRD IAG7 F5 y tabla de estados (.backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md); T-167 (módulo @app/iag7), T-270 (paso de extensión, aún no visible en esta copia del tablero), T-169 (regla del código de agencia) y T-272 (depende de T-271 por moveToDelayed y DelayedError).
Hecho cuando: el PRD de IAG7 describe el flujo de dos pasos, y las tareas que el diseño sustituye están retiradas o reorientadas con una nota que lo explica.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 F5, el flujo y la tabla de estados del PRD de IAG7 describen el paso 1 (OCR), la identificación, el paso 2 opcional con perfil y el motor de reglas, y enlazan doc-12
- [x] #2 T-167 y T-270 quedan archivadas o reorientadas con una nota que cita doc-12
- [x] #3 T-169 expresa el código de agencia como campo obligatorio del perfil de los proveedores afectados, con la regla del motor que decida el propietario
- [x] #4 T-272 depende de T-276 en vez de T-271, porque el job aplazado vive en el paso 2
- [x] #5 T-271 queda cerrada sin merge, con una nota que dice que su rama task/T-271 (commit 86f9803e1) se conserva en origin solo para copiar ficheros concretos, nunca para fusionarla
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
2026-10-15 — El F5 del PRD de IAG7 ya recoge (PR #452) casos decididos por el propietario que la reescritura debe conservar: el localizador es optativo (si falta, la factura sigue); el código de agencia es obligatorio solo para ciertos proveedores y su ausencia lleva a revisión; ante un fallo definitivo del modelo hay dos salidas excluyentes, reprocesar o corregir y guardar; y el modelo nunca pisa un valor que corrigió una persona. Al archivar T-270, su diseño está en la rama task/T-270 (openspec/changes/add-portal-async-invoice-extension/proposal.md); la rama se puede borrar después.

2026-10-20 — Vuelve a To Do por decisión del propietario: antes se hace T-169, que decide la regla del código de agencia (criterio #3). Ya hecho en el tablero: #2 (T-167 y T-270 ya estaban archivadas con nota que cita doc-12), #4 (T-272 depende de T-276, con comentario) y #5 (T-271 archivada con la nota de la rama task/T-271 y el commit 86f9803e1). El cambio del PRD (#1) se descartó con el worktree y hay que rehacerlo. Flujo medido en el código: OCR → Extraída → identificación y reglas de identificación → paso 2 (Extensión en curso; fallo → Extensión fallida, que avisa como revisión) → comprobación de obligatorios del perfil (→ En revisión) → reglas de negocio.

## Registro de ejecución

- **Modo:** supervisada — mode:supervised; el criterio #3 esperaba una decisión del propietario (T-169)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #530
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-25 22:40
---
Evidencia de los criterios (2026-10-25, rama task/T-278):
1. PRD IAG7: F5 reescrito como extracción en dos pasos (paso 1 OCR, identificación, paso 2 opcional con perfiles de extracción, comprobación de obligatorios y motor de reglas), con enlace a doc-12; supuesto 1.2, flujo de la sección 3 y filas de F5 en fases y estimación alineados. La tabla de estados ya coincidía con el código (EXTENDING, EXTENDING_FAILED → En revisión) desde el commit 7b6f05680. Corregida además una frase contradictoria con doc-12 (decisión 3) y con el código (business-partner-portal-reconcile-extraction-step-two.function.ts): el paso 2 sustituye el valor del OCR en los campos que lee y nunca pisa una corrección humana; no solo rellena vacíos.
2. T-167 y T-270 archivadas con nota que cita doc-12 (.backlog/archive/tasks/).
3. T-169, nota del 2026-10-20: el código de agencia obligatorio es una fila isRequired del perfil de cada proveedor obligado, no una regla del motor; la carga de esos datos pasó a T-170 (nota de T-311 del 2026-10-23). El F5 del PRD ya lo describe así.
4. T-272 depende de T-276 (backlog task view T-272).
5. T-271 archivada con la nota de la rama task/T-271 y el commit 86f9803e1.
DoD: pnpm --filter aurora-back test src/@app/business-partner-portal/ = 147 ficheros, 2104 tests en verde. Prettier no aplica: .backlog/docs/ está fuera de PRETTIER_WORKSPACES; no hay barrels en el diff.
---

created: 2026-10-25 22:40
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/530
---

created: 2026-10-25 22:51
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
