---
id: T-354
title: Cifrar y enmascarar los datos bancarios de las formas de pago del proveedor
status: In Progress
assignee: []
created_date: '2026-11-02T23:49:00Z'
updated_date: '2026-11-03T09:11:00Z'
labels:
  - tier:complex
  - lane:frontier
  - mode:supervised
  - bc:business-partner-portal
  - path:direct
milestone: m-25
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/624
priority: high
type: bug
ordinal: 225001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Detectado al documentar business-partner-portal (PR #624). `partner-payment-method` guarda `accountNumber`, `iban`, `routingNumber` y `swiftCode` como varchar en claro, y las lecturas de la API (GraphQL y REST) los devuelven sin enmascarar (`cliter/business-partner-portal/partner-payment-method.aurora.yaml:73-100`). Cualquier rol con permiso de lectura ve los datos bancarios completos de todos los proveedores.

Complex: cambia el almacenamiento (cifrado en reposo), exige migrar las filas existentes y decidir qué lectura devuelve el dato en claro (por ejemplo, el envío al ERP) y cuál lo enmascara. Hay un precedente en la plataforma: los valores SECRET de tools/key-value se cifran y la API los devuelve enmascarados (BR-TOOLS-KEY-VALUE-001).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/partner-payment-method/

Files to touch:
- cliter/business-partner-portal/partner-payment-method.aurora.yaml
- backend/src/@app/business-partner-portal/partner-payment-method/
- backend/src/@api/business-partner-portal/partner-payment-method/
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-payment-method/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los cuatro datos bancarios se guardan cifrados en la base de datos
- [ ] #2 Las lecturas de la API devuelven los datos bancarios enmascarados; solo el consumidor del servidor que los necesita los descifra
- [ ] #3 Las filas existentes quedan cifradas por una migración
- [ ] #4 /security-review ejecutado sobre el diff, sin hallazgos confirmados abiertos
- [ ] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Experimento T-351: sigue doc-14. Experimento: vía directa con plan — no usar SDD (orden explícita del owner, 2026-11-03).
<!-- SECTION:NOTES:END -->
