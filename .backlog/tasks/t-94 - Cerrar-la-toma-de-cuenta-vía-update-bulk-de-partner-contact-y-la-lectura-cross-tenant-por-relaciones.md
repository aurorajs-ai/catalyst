---
id: T-94
title: >-
  Cerrar la toma de cuenta vía update bulk de partner-contact y la lectura
  cross-tenant por relaciones
status: In Progress
assignee: []
created_date: '2026-09-15 18:30'
updated_date: '2026-09-15 23:25'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:business-partner-portal'
milestone: m-2
dependencies: []
references:
  - T-82
priority: high
type: bug
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la puerta de seguridad de T-82 encontró dos vulnerabilidades PREVIAS a T-82 en la superficie de partner-contact. T-82 no las introduce, pero tampoco las cierra, y la primera es crítica.

1. CRÍTICO — toma de control de cualquier cuenta IAM. El update bulk de partner-contact escribe el payload directamente en el repositorio sin pasar por el servicio de aprovisionamiento, así que salta la regla de que solo el aprovisionamiento fija accountId y salta assertPartnerTenantInCallerScope. Los campos accountId, isUser, businessPartnerId e isPrincipal no son readOnly. Un llamante con businessPartnerPortal.partnerContact.update puede, en dos pasos, apuntar un contacto de su propio tenant a la cuenta de otra persona (un administrador incluido) y luego, con un update individual que traiga password, resetear la contraseña de esa cuenta: el servicio toma payload.accountId desde el contacto guardado y llama a syncAccount, que no comprueba procedencia. Variantes de la misma vía: desaprovisionar cuentas del portal de otro tenant, re-alojar un contacto bajo un partner ajeno sin la guarda, y saltar la unicidad del contacto principal.

2. ALTO — lectura cross-tenant de contactos. business-partner sigue con hasTenant false y sus lecturas aceptan un query del cliente con relations. Pidiendo relations contacts se obtienen los contactos de todos los tenants, con email, teléfono y accountId. Esto anula en la práctica el aislamiento de partner-contact que T-82 activa: el criterio 4 de T-82 se cumple para el propio módulo, pero no protege la travesía por relaciones.

Evidencia verificada a mano en la rama task/T-82: business-partner-portal-update-partner-contacts.handler.ts:34 llama a updateService.main sin aprovisionamiento; el field schema de partner-contact no marca readOnly en accountId, isUser, businessPartnerId ni isPrincipal; business-partner-portal-iam-provisioning.service.ts hace payload.accountId = previousContact.accountId en la rama true a true y llama a syncAccount; iam-account-provisioner.adapter.ts syncAccount no comprueba clientId ni tenant.

Coordinación: toca ficheros que T-82 modifica, en particular el servicio de aprovisionamiento. Conviene partir de T-82 una vez mergeada, o coordinar la rama para no pisarse.

Hecho cuando: ninguna de las dos vías funciona y un test reproduce cada una y demuestra que falla.

Test command: pnpm --filter aurora-back test

Files to touch:
- cliter/business-partner-portal/partner-contact.aurora.yaml
- backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.handler.ts
- backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts
- backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.ts
- cliter/business-partner-portal/business-partner.aurora.yaml
- backend/src/@api/business-partner-portal/business-partner/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El update bulk de partner-contact no puede escribir accountId, isUser, businessPartnerId ni isPrincipal: o esos campos no son escribibles por el cliente, o la operación bulk se rechaza cuando los trae
- [ ] #2 syncAccount del aprovisionador de cuentas verifica la procedencia antes de sincronizar: la cuenta pertenece al cliente OAuth del portal y al tenant del contacto
- [ ] #3 Un test reproduce la cadena de toma de cuenta completa (accountId ajeno por bulk y después update individual con password) y demuestra que la contraseña de la cuenta víctima no cambia
- [ ] #4 Una lectura de business-partner con relations contacts no devuelve contactos de un tenant fuera del alcance del llamante, y un test lo demuestra
- [ ] #5 La revisión de seguridad en contexto fresco no deja hallazgos confirmados sobre esta superficie
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Via SDD. Paso 1 investigar la superficie con un sub-agente lector. Paso 2 escribir los artefactos OpenSpec del cambio close-partner-contact-account-takeover. Paso 3 aplicar con TDD test primero. Paso 4 security-review en contexto fresco. Paso 5 judgment-day con dos jueces. Nota de entorno: el binario openspec existe en Library pnpm bin pero el PATH del despachador no lo incluye, asi que los comandos opsx no arrancan en el carril frontier. Los artefactos se escriben a mano con el mismo esquema spec-driven.
<!-- SECTION:PLAN:END -->
