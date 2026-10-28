---
id: T-40
title: Translate the biller module's raw English labels
status: Done
assignee: []
created_date: '2026-09-09 22:24'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:minor'
  - 'lane:local'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
references:
  - T-39
priority: low
type: chore
ordinal: 35500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Every English label of the biller/customer module is still the raw key: `TaxId`, `PostalCode`, `BillingCycle`, `RegisteredAt`, `DeregisteredAt`, `IsBillingFailureSimulated`. The English panel renders camelCase identifiers where a human label belongs.

Surfaced while laying out the customer form (T-39): the new section header reads "Simulation (demo)" and the control right under it reads "IsBillingFailureSimulated".

Check the other biller modules (tariff, device, transit, service, charge) for the same gap while in the file, but keep the change to `en.json` only.

Note on BR-BILLER-005: the rule requires the panel to label `isBillingFailureSimulated` visibly as a demonstration control. The section title added by T-39 already satisfies it in English; a proper label for the control itself reinforces it.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/public/i18n/biller/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 No multi-word camelCase key under the biller scope of en.json keeps its own identifier as its value. Single-word keys (Code, Name, Status, Email, Period) keep their current value: that is the repo convention for base English labels, not a defect.
- [x] #2 IsBillingFailureSimulated reads as a human label naming it a demo control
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
Edit frontend/public/i18n/biller/en.json: translate every multi-word camelCase key under the biller scope to a human-readable English label, leave single-word values untouched, make IsBillingFailureSimulated name it a demo control; then run pnpm --filter aurora-front test.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC#1: verified via grep for values containing an internal capital in frontend/public/i18n/biller/en.json — the only remaining internal-capital value is 'PDF' (single-word, correct label). All 90 multi-word camelCase self-values translated (TaxId->Tax ID, PostalCode->Postal Code, BillingCycle->Billing Cycle, RegisteredAt->Registration date, DeregisteredAt->Deregistration date, CustomerId->Customer ID, SerialNumber->Serial number, PayPerUseFrom/To->Pay Per Use From/To, EventType->Event type, BaseAmount/DiscountAmount/TaxRate/NetAmount/GrossAmount->spaced forms, CustomersTotal/Ok/Failed, InvoicesCreated, FailureReason, StartedAt/FinishedAt/CancelledAt, JobsTotal/Completed/Failed/Pending, JobId->Job ID, RecordedAt/RetriedAt, IsResolved->Resolved, PeriodStart/End, IssuedAt, DueDate, IdempotencyKey, Net/Tax/GrossTotal, ToRefund->Refundable (boolean per backend schema), DeviceCount, SourceRef, IsPartial->Partial, InvoiceCount, TotalAmount, GeneratedAt, RowId->Row ID in all 13 modules). Single-word values (Code, Name, City, Email, Status, Period, ...) untouched. AC#2: IsBillingFailureSimulated now reads 'Simulate billing failure (demo)' — names it a demo control, matching the existing 'Simulated failure (demo)' style in billing-run scope and satisfying BR-BILLER-005. Test: pnpm --filter aurora-front test -> 161 files / 1888 tests passed. Prettier: edits replaced string-literal contents in place only; indentation/quotes/structure unchanged.

Cierre a mano (sesion interactiva, 2026-09-11). DoD#1: pnpm --filter aurora-front test -> 161 ficheros / 1888 tests OK (intento 2, log +1312s, posterior a todas las ediciones); ademas verificado que ningun spec del frontend afirma sobre las cadenas cambiadas. DoD#2: prettier --check sobre frontend/public/i18n/biller/en.json desde el workspace aurora-front -> OK; el diff no contiene TypeScript, asi que HR-BARRELS no tiene nada que lintar. DoD#3: AC#1 y AC#2 marcados con evidencia en las notas del intento 2. DoD#4: PR https://github.com/avvale/aurora-catalyst/pull/147 -> main.

## Registro de ejecución

- **Modo:** headless — lane:local
- **Resultado del intento 1:** Blocked (crash)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-40/intento-2
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 21:24
---
crash
Rama: task/T-40
Log: .backlog/.dispatch/T-40/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-11 06:07
---
Attempt 1 hit the local lane's 30-minute timeout with zero edits. Cause: acceptance criterion #1 was impossible as written — 160 of the 293 biller values equal their own key, and most are correct English labels (Code, Name, City, Email). Criterion #1 is now rewritten. The real defect is the 90 multi-word camelCase keys across all biller modules. Translate only those; leave every single-word value untouched. The local lane denies awk and node -e: do not measure with them, just edit the file.
---

created: 2026-09-11 06:38
---
crash
Rama: task/T-40
Log: .backlog/.dispatch/T-40/intento-2/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-11 07:08
---
Cerrado a mano. El intento 2 completó el trabajo y lo dejó en task/T-40 (90 claves, un solo fichero), pero agotó el timeout de 30 minutos del carril antes de emitir su informe final, asi que el despachador lo registro como crash y no abrio PR. Verificado desde la sesion interactiva: JSON valido, prettier --check OK sobre el fichero de la rama desde el workspace aurora-front, ningun spec del frontend afirma sobre estas cadenas. Se abre la PR a mano.
---

created: 2026-09-11 07:15
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
