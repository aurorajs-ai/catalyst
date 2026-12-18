---
id: T-506
title: Corregir los e2e del backend que fallan de forma permanente o puntual
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-18T11:12:33Z'
updated_date: '2026-12-18T17:25:24Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
  - bc:iam
  - bc:tools
  - bc:o-auth
dependencies: []
references:
  - T-503
priority: medium
type: spike
ordinal: 378001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la suite e2e del backend tiene 14 tests en rojo en 4 ficheros, y una vez rechazó a la vez todos los códigos TOTP válidos. Un rojo permanente oculta los fallos nuevos.

Evidencia: T-503, ejecución completa `pnpm test:e2e --maxWorkers=4` del 2026-12-18 (fallan igual con y sin el cambio de T-503):
- purchase-invoice-review: 7 fallos («expected 150 to be 176»), DrizzleQueryError al insertar/actualizar legal_entity.
- core-back-exception-status: 2 fallos («expected 'INTERNAL_SERVER_ERROR' to be 404»), `TypeError: account.dTenants is not iterable`.
- user-sensitive-fields-masking: 3 fallos (casos 2, 3 y 4), «expected undefined to be 403».
- assistant-ask: 2 fallos, `toEqual` distinto en los casos REST «access» y «refusal».
- two-factor-sign-in: 1 de 85 ejecuciones, los 11 tests TOTP con 400 a la vez y un timeout de 5 s; hipótesis sin medir: desfase de reloj host↔Postgres en Docker (33 sondas posteriores ≤ 0,6 s).

Hecho cuando: cada fallo tiene su causa medida y queda corregido en origen (test, código o estado de la base de datos local), o descartado con medición.

Test command: pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts test/acceptance/iam/core-back-exception-status.e2e-spec.ts test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts test/acceptance/tools/assistant-ask.e2e-spec.ts

Files to touch:
- backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts
- backend/test/acceptance/iam/core-back-exception-status.e2e-spec.ts
- backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts
- backend/test/acceptance/tools/assistant-ask.e2e-spec.ts
- backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 purchase-invoice-review: causa de los 7 fallos medida y corregida en origen, o descartada con medición
- [x] #2 core-back-exception-status: causa de los 2 fallos (dTenants is not iterable) medida y corregida en origen
- [x] #3 user-sensitive-fields-masking: causa de los 3 fallos (casos 2, 3 y 4) medida y corregida en origen
- [x] #4 assistant-ask: causa de los 2 fallos (casos REST access y refusal) medida y corregida en origen
- [x] #5 Rechazo puntual de códigos TOTP en two-factor-sign-in: se mide si se repite (N ejecuciones con sonda de reloj host↔Postgres) y, si se repite, se corrige en origen; si no, se cierra con la medición
- [x] #6 Suite e2e completa (pnpm test:e2e --maxWorkers=4) en verde, o cada fallo restante explicado
- [x] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Procesos y reglas de negocio de `iam` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #9 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #10 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #11 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #12 Manual de `iam` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #13 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #14 Manual de `o-auth` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencia (rama task/T-506, commit 987ce1357; todos los fallos eran tests desactualizados frente al código):
- #1 purchase-invoice-review: 6 pruebas creaban la factura sin proveedor; desde 47424e295 (BR-BPP-PURCHASE-INVOICE-HEADER-079) sin proveedor el catálogo de impuestos está vacío y el impuesto deriva 0. Fix: createInvoice({ withSupplier }) e impuestos en el país de la dirección de facturación. La 7.ª esperaba evidence/operator en DOUBT_ACTION; 69b03be55 (-082) lo reduce a { field, kind, from, to }: aserción toEqual estricta. El DrizzleQueryError sobre legal_entity de T-503 no se reprodujo (0 apariciones en 4 ejecuciones).
- #2 core-back-exception-status y #3 user-sensitive-fields-masking: la cuenta falsa no llevaba dTenants, requerido por el puerto AuthenticatedAccount y copiado por authenticatedAccountToRequestIdentity desde a258a1058. Fix: dTenants: [] en las cuentas falsas.
- #4 assistant-ask: 5c27eb992 añadió isPushToTalkEnabled/isHandsFreeEnabled al estado; el test REST comparaba el cuerpo entero. Fix: toMatchObject sobre isAvailable (los modos de voz los cubre el spec del handler).
- #5 TOTP: 100 ejecuciones de two-factor-sign-in, 0 fallos (23/23 en cada una); sonda de reloj host↔Postgres antes de cada ejecución: desfase < 620 ms en todas (cota común [-37, 530] ms), muy por debajo de la ventana TOTP de 30 s. Hipótesis de desfase descartada; no se repite.
- #6 Suite e2e completa (pnpm test:e2e --maxWorkers=4 desde backend/): 73 ficheros OK, 1 omitido; 1123 tests OK, 3 omitidos; 0 fallos.
- #7-#10 br:check --branch: 0 reglas impactadas; processes:validate OK (9 ficheros). Sin cambios en los 4 BC.
- #11-#14 Manual: el diff solo toca 4 *.e2e-spec.ts (sin src/, blueprint/ ni frontend), sin comportamiento visible: sin cambios.
- Gates: judgment-day (1 juez, Medium) 0 hallazgos, conformidad #1-#4 present; /code-review medium sin hallazgos importantes; Prettier OK; hr:lint-barrels: 114 avisos previos, ninguno en el diff.

PR: https://github.com/aurorajs-ai/catalyst/pull/895

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised del triaje; ejecutada en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #895
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-18T17:25:24Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
