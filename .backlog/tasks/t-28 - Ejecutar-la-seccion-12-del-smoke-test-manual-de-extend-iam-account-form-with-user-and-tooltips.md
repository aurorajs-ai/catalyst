---
id: T-28
title: >-
  Ejecutar la seccion 12 del smoke test manual de
  extend-iam-account-form-with-user-and-tooltips
status: Done
assignee: []
created_date: '2026-09-09 13:18'
updated_date: '2026-09-13 18:27'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:iam'
  - 'kind:verification'
milestone: m-2
dependencies: []
references:
  - T-18
  - T-2
  - openspec/changes/extend-iam-account-form-with-user-and-tooltips/tasks.md
priority: medium
type: task
ordinal: 30750
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
VERIFICACION MANUAL. Requiere una persona con la aplicacion levantada. No es automatizable tal como
esta escrita.

## El hueco

El change `extend-iam-account-form-with-user-and-tooltips` tiene una seccion 12 de smoke test manual
en su `tasks.md`. Su codigo esta en `main` desde hace tiempo. Los SIETE items de esa seccion siguen
sin marcar.

## Por que importa, y no es papeleo

De ese hueco han salido ya DOS bugs, ambos encontrados por casualidad y ambos con severidad real:

- T-2 — el formulario de editar cuenta no cargaba los datos.
- T-18 — el selector Tipo se podia cambiar en modo edicion. El item 12.4 describia EXACTAMENTE ese
  defecto. Estaba escrito, nadie lo ejecuto, y el bug llego a main.

Dos de siete items sin ejecutar produjeron dos defectos. Los otros cinco siguen sin mirar.

## Que hacer

Ejecutar los siete items contra la aplicacion, marcar cada uno en el `tasks.md` del change con la
evidencia observada, y abrir tarea propia por cada defecto que aparezca — con `--ref` a esta tarea.
NO ampliar el alcance de esta tarea para arreglar lo que se encuentre: esta tarea VERIFICA, no
corrige.

Nota util: el item 12.4 ya esta cubierto por T-18 (PR #119, fusionada). Se puede marcar citando esa
PR en lugar de repetir la comprobacion a mano.

Test command: pnpm --filter aurora-front test

Files to touch:
- openspec/changes/extend-iam-account-form-with-user-and-tooltips/tasks.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los siete items de la seccion 12 estan marcados en el tasks.md del change, cada uno con la evidencia observada
- [x] #2 El item 12.4 esta marcado citando la PR #119 en lugar de repetir la comprobacion
- [x] #3 Cada defecto encontrado tiene su propia tarea creada con --ref a esta, y ninguno se arregla dentro de esta tarea
- [x] #4 Si algun item resulta inejecutable o quedo obsoleto, esta escrito por que en lugar de marcarlo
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
Ejecutado el 2026-09-13 contra la aplicación levantada (frontend `localhost:4200`, backend `localhost:9080`, Postgres local). El ejecutor condujo Chrome directamente y observó cada resultado de primera mano.

**Evidencia por criterio:**

- **#1** — Los siete items están marcados en `openspec/changes/extend-iam-account-form-with-user-and-tooltips/tasks.md`, cada uno con la evidencia observada (commit de la rama `task/T-28`).
- **#2** — 12.4 cita la PR #119 (merge `4b393c1fe099d22e5a946e1b4d94c46de05d3015`) para el control Tipo deshabilitado. Se volvió a observar igualmente: `#type` tiene `disabled === true`.
- **#3** — No apareció ningún defecto, así que no se creó ninguna tarea de seguimiento. Los siete items pasaron.
- **#4** — Ningún item resultó inejecutable. El único límite documentado está en 12.7: se verificó el contrato ARIA que produce el anuncio (`role="alert"`, `aria-invalid`, `aria-describedby` que resuelve), pero no se hizo una comprobación de audio con un lector de pantalla real.

**Datos de prueba que quedan en la base local:** las cuentas `t28-smoke-service` (SERVICE) y `t28-smoke-user` (USER). No se borraron.

**Verificación:** `pnpm --filter aurora-front test` → 169 ficheros, 1930 tests, todos pasan. El diff es un único fichero markdown, fuera del alcance de prettier y del lint de barrels.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-13 18:27
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Los siete items de la sección 12 quedan ejecutados y marcados con la evidencia observada. No apareció ningún defecto, así que no se creó ninguna tarea de seguimiento.

PR: https://github.com/avvale/aurora-catalyst/pull/176 (rama `task/T-28`).

**Lo que cierra el hueco.** El item 12.4 describía el defecto de T-18 y nadie lo había ejecutado. Ahora los siete tienen evidencia concreta en `openspec/changes/extend-iam-account-form-with-user-and-tooltips/tasks.md`, no una marca a ciegas.

**Las tres pruebas que dan más confianza:**

1. *Password sin cambios (12.4).* Se capturó el payload real de `IamUpdateAccountById`: lleva `user = { id, name, surname, langId, isTwoFactorAuthenticationEnabled }` y ninguna clave `password`. Es evidencia directa del mecanismo, no una inferencia desde el resultado.
2. *Etiquetas vacías (12.6).* Se forzó con un mock de red sobre `IamPaginateTags` (16 → 0) en vez de borrar datos. El selector desapareció. El mock se retiró después.
3. *Autoselección de cliente (12.6).* Las dos altas salieron bien sin elegir cliente nunca, aunque `clientId` es obligatorio.

**Límite declarado.** En 12.7 se verificó el contrato ARIA que produce el anuncio (`role="alert"`, `aria-invalid`, `aria-describedby` que resuelve), no el audio de un lector de pantalla real.

**Residuo.** Quedan en la base local las cuentas de prueba `t28-smoke-service` y `t28-smoke-user`.

**Verificación.** `pnpm --filter aurora-front test` → 169 ficheros, 1930 tests, todos pasan.
<!-- SECTION:FINAL_SUMMARY:END -->
