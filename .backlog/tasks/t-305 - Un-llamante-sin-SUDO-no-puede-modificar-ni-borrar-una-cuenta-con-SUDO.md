---
id: T-305
title: Un llamante sin SUDO no puede modificar ni borrar una cuenta con SUDO
status: Done
assignee: []
created_date: '2026-10-21 08:50'
updated_date: '2026-10-21 11:05'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:iam'
milestone: m-25
dependencies:
  - T-304
references:
  - T-304
priority: high
type: bug
ordinal: 176001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un llamante sin SUDO con iam.account.update puede cambiar la contraseña, el email o isActive de una cuenta con SUDO, o quitarle roles, y después entrar con esa cuenta. Por API ya ocurre en main (sin roleIds la guarda de roles no corre); tras T-304 también ocurre desde el formulario de cuenta.

Evidencia: revisión de T-304 (juez B de judgment-day y /code-review medium, 2026-10-21): iam-update-account-by-id.handler.ts:168 y :240 (la guarda solo corre con roleIds) y :339-354 (user.password sin comparar llamante y destino).

Hecho cuando: iamUpdateAccountById e iamDeleteAccountById rechazan a un llamante sin SUDO si la cuenta destino tiene SUDO; un llamante con SUDO sigue pudiendo.

Test command: pnpm --filter aurora-back test src/@app/iam/account/application/

Files to touch:
- backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
- backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.ts
- blueprint/iam/business-rules/account.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un llamante sin SUDO que actualiza por id una cuenta con SUDO (cualquier campo, con o sin roleIds) recibe un rechazo y no se persiste nada
- [x] #2 Un llamante sin SUDO que borra por id una cuenta con SUDO recibe un rechazo y la cuenta sigue existiendo
- [x] #3 Un llamante con SUDO puede actualizar y borrar una cuenta con SUDO
- [x] #4 Un llamante sin SUDO sigue pudiendo editar una cuenta sin SUDO aunque tenga roles con permisos que él no tiene (BR-IAM-ACCOUNT-017 no cambia)
- [x] #5 Una regla de negocio nueva en blueprint/iam/business-rules/account.md describe la protección y los dos handlers la citan con @rule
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
- **Fuente:** PR #511
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-21 10:00
---
Evidencia de los criterios (commit 81d7f462e, rama task/T-305):

- #1: guarda en `iam-update-account-by-id.handler.ts:101-129`, antes de cualquier escritura. Tests «SUDO target protection (T-305)» en el spec del handler: comprueban isActive + contraseña y `roleIds: []`, y que no se llama a updateById, userUpdateById ni al revocador.
- #2: guarda en `iam-delete-account-by-id.handler.ts:60-89`, antes de `deleteByIdService`. Tests con llamante sin SUDO y con llamante `undefined` (fallo cerrado).
- #3: tests «allows a SUDO caller…» en los dos specs.
- #4: la región de BR-017 no cambia; los tests de BR-017 siguen en verde, más un test de regresión nuevo.
- #5: BR-IAM-ACCOUNT-018 en `blueprint/iam/business-rules/account.md`, citada con `@rule` en los dos handlers; `pnpm br:validate`: 0 errores, 0 warnings.

La guarda decide el SUDO del destino por sus roles actuales, no por el snapshot `dPermissions`: editar un rol no recalcula el snapshot de sus cuentas (hallazgo de judgment-day, ronda 1). La lectura de roles reenvía `handlerMeta` para ir dentro de la transacción del llamante (hallazgo de /code-review medium).

Puertas: /security-review sin hallazgos; judgment-day con dos jueces, APPROVED en la ronda 2; /code-review medium aplicado. Tests: `pnpm --filter aurora-back test src/@app/iam/account/application/ src/@bridges/iam/account/` → 258/258. Prettier aplicado al diff; hr:lint-barrels solo da un aviso antiguo y no bloqueante en el spec de update (línea 17).
---

created: 2026-10-21 10:01
---
PR abierta a main: https://github.com/avvale/aurora-catalyst/pull/511
---

created: 2026-10-21 11:05
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
