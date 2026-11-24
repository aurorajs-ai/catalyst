---
id: T-216
title: Renombrar los modos de pago a formas de pago y añadir su dirección
status: Done
assignee: []
created_date: '2026-09-28 22:13'
updated_date: '2026-09-29 08:11'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-210
priority: medium
type: enhancement
ordinal: 88001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: payment-mode y payment-collection-mode tienen nombres confusos. El segundo no es un modo de cobro: guarda los datos de pago de cada partner, para cobrar y para pagar. El catálogo no dice si un método sirve para cobrar o para pagar.
Evidencia: blueprint/business-partner-portal/payment-mode.aurora.yaml sin campo de dirección; payment-collection-mode.aurora.yaml guarda IBAN, SWIFT y tarjeta del partner; la descripción de business-partner.aurora.yaml lo llama «payment terms». Diseño cerrado en sesión el 2026-09-28 (modelo B).
Hecho cuando: el módulo payment-mode se llama payment-method y tiene direction INCOMING | OUTGOING; payment-collection-mode se llama partner-payment-method; una migración renombra las tablas sin perder datos.

Test command: pnpm --filter aurora-back test business-partner-portal

Files to touch:
- blueprint/business-partner-portal/
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@api/graphql.ts
- backend/src/@config/drizzle/aurora-field-schemas.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/business-partner-portal/
- frontend/public/i18n/navigation/
- openspec/specs/business-partner-portal-modules/spec.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El módulo, la tabla, el agregado y los permisos de payment-mode se llaman payment-method (business_partner_portal_payment_method, businessPartnerPortal.paymentMethod.*)
- [x] #2 payment-method tiene direction: enum INCOMING | OUTGOING, obligatorio, sin defaultValue en el YAML y sin valor BOTH
- [x] #3 El módulo, la tabla, el agregado y los permisos de payment-collection-mode se llaman partner-payment-method; su FK paymentModeId pasa a paymentMethodId y la relación de business-partner pasa a partnerPaymentMethods
- [x] #4 La migración elimina las tablas antiguas y crea las nuevas (DROP + CREATE, sin ningún RENAME); no conserva filas; pnpm db:check pasa
- [x] #5 Los ficheros .origin de la regeneración están conciliados; grep sin referencias a payment-mode ni payment-collection-mode fuera de las migraciones, también en el espejo del packager
- [x] #6 Las etiquetas de la UI en español dicen «Formas de pago» y «Formas de pago del partner»; la descripción de business-partner ya no habla de payment terms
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
Decisión del propietario 2026-09-29: no hace falta conservar datos. La migración borra las tablas antiguas y crea las nuevas. direction es obligatorio y sin valor por defecto (opción A). Sustituye a la frase de la descripción que pedía renombrar sin perder datos.

Evidencia de criterios (rama task/T-216): 1 seed.ts regiones businessPartnerPortal.paymentMethod y tabla business_partner_portal_payment_method en migration.sql. 2 payment-method.aurora.yaml direction enum INCOMING y OUTGOING nullable false sin defaultValue; columna direction varchar NOT NULL sin DEFAULT. 3 partner-payment-method.aurora.yaml con paymentMethodId; relación partnerPaymentMethods en business-partner.aurora.yaml y relations.ts. 4 migración 20260929070221_replace_payment_mode_with_payment_method con 2 DROP TABLE, 2 CREATE TABLE y 0 RENAME; db:check sin drift. 5 cero ficheros .origin; grep de nombres antiguos fuera de migraciones da 0, espejo del packager incluido. 6 navigation es.json Formas de pago y Formas de pago del partner; la descripción de business-partner no menciona payment terms. Revisión: dos jueces más re-juicio aprobado; code-review medium sin hallazgos nuevos. Tras el despliegue hay que asignar a mano los permisos paymentMethod y partnerPaymentMethod a los roles; los permisos antiguos quedan huérfanos.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #350
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-29 08:11
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
