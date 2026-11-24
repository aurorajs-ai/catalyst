---
id: T-130
title: Crear los contactos de sociedad con suscripción a avisos
status: Done
assignee: []
created_date: '2026-09-18 20:30'
updated_date: '2026-09-25 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-129
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F13) avisa por correo a los contactos de cada sociedad según el tipo de aviso al que se suscriben. partner-contact pertenece al proveedor, no a la sociedad, y no tiene suscripciones.
Evidencia: mapa de huecos del 2026-09-18; blueprint/business-partner-portal/partner-contact.aurora.yaml cuelga de business-partner. PRD F13.
Hecho cuando: cada sociedad tiene N contactos y cada contacto declara a qué tipos de aviso se suscribe, dentro del catálogo cerrado del PRD.

Test command: pnpm --filter aurora-back test business-partner-portal/legal-entity-contact

Files to touch:
- blueprint/business-partner-portal/legal-entity-contact.aurora.yaml
- blueprint/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/business-partner-portal/legal-entity-contact/
- backend/src/@api/business-partner-portal/legal-entity-contact/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@app/business-partner-portal/index.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El contacto tiene relación many-to-one con legal-entity, nombre, correo y flag de activo
- [x] #2 Los tipos de aviso son los seis del PRD: duplicidad, bloqueada sin proveedor, en revisión, error de envío a SAP, retención liberada, configuración de sociedad incompleta
- [x] #3 Una suscripción con un tipo de aviso fuera del catálogo se rechaza, con test que lo prueba
- [x] #4 catalyst generate emite backend y frontend sin ficheros .origin pendientes, y pnpm db:check pasa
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
Retomar la rama task/T-130 sin reescribir lo generado. 1) Regenerar backend y frontend con catalyst generate para confirmar cero .origin pendientes, resolviendo con origin reject las 4 propuestas que revertian trabajo relevante. 2) Corregir el formato de backend/src/@api/graphql.ts al del generador (no Prettier) para que el diff contra main sea solo los tipos de LegalEntityContact. 3) Traducir las claves i18n nuevas (en/es) que el regen del frontend habia dejado sin traducir, siguiendo el patron ya establecido en los mismos ficheros. 4) Ejecutar el test command declarado y pnpm db:check. 5) Marcar los 4 criterios de aceptacion con su evidencia.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: blueprint/business-partner-portal/legal-entity-contact.aurora.yaml declara legalEntityId como many-to-one hacia BusinessPartnerPortalLegalEntity (relationship.type many-to-one, field legalEntity), y los campos name (varchar, obligatorio), email (varchar, obligatorio) e isActive (boolean, defaultValue true).

AC2: el mismo YAML declara notificationTypes como array de enum con los seis valores del PRD F13: DUPLICATE_INVOICE, BLOCKED_WITHOUT_SUPPLIER, INVOICE_IN_REVIEW, SAP_SEND_ERROR, HOLD_RELEASED, INCOMPLETE_LEGAL_ENTITY_CONFIGURATION. El mismo catalogo vive en BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_CONTACT_NOTIFICATION_TYPES (shared/functions), usado por la validacion de AC3.

AC3: businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid (legal-entity-contact/shared/functions) lanza BadRequestException si algun valor de notificationTypes no esta en el catalogo cerrado; la llaman los handlers create, update-by-id y update-batch antes de persistir, porque el ArrayTypeHandler generado solo valida la forma del array, nunca la pertenencia al enum de cada elemento. Su spec cubre: catalogo completo aceptado, null, undefined, array vacio, valor invalido rechazado, mensaje que nombra el valor ofensor, y variante en minusculas rechazada. pnpm --filter aurora-back test business-partner-portal/legal-entity-contact -> 3 ficheros, 14 tests, todos en verde.

AC4: catalyst generate back module y front module (business-partner-portal/legal-entity-contact, --force --no-review) no dejaron .origin pendientes: catalyst origin list responde No origin files found tras rechazar 4 propuestas del regen backend que revertian trabajo ajeno o relevante (el seeding de key-value preexistente en main, sin relacion con esta tarea, y la validacion del catalogo de AC3). El regen del backend tambien corrigio backend/src/@api/graphql.ts al formato nativo del generador ts-node generate-typings (4 espacios, comillas dobles, sin coma final): un regen anterior lo habia dejado con el formato de Prettier del proyecto (2 espacios, comillas simples), y eso inflaba el diff contra main a 9105 lineas para 355 tipos identicos; ahora el diff contra main queda en 105 lineas, solo los tipos nuevos de LegalEntityContact. El regen del frontend dejo 4 claves i18n nuevas (en/es, business-partner-portal y navigation) sin traducir al patron del resto del fichero; se tradujeron a mano siguiendo las entradas ya existentes de legal-entity y partner-contact. pnpm db:check -> Sin drift: *.schema.ts esta alineado con el snapshot.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (error_max_turns)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-130/intento-2
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-25 08:00
---
error_max_turns
Rama: task/T-130
Log: .backlog/.dispatch/T-130/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): packages/cli/dist/ai/adapters/base.adapter.d.ts, packages/cli/dist/ai/adapters/base.adapter.js, packages/cli/dist/ai/adapters/claude.adapter.d.ts, packages/cli/dist/ai/adapters/claude.adapter.js, packages/cli/dist/ai/adapters/codex.adapter.d.ts, packages/cli/dist/ai/adapters/codex.adapter.js, packages/cli/dist/ai/adapters/copilot.adapter.d.ts, packages/cli/dist/ai/adapters/copilot.adapter.js, packages/cli/dist/ai/adapters/gemini.adapter.d.ts, packages/cli/dist/ai/adapters/gemini.adapter.js, packages/cli/dist/ai/adapters/inquirer-prompt.adapter.d.ts, packages/cli/dist/ai/adapters/inquirer-prompt.adapter.js, packages/cli/dist/ai/adapters/opencode.adapter.d.ts, packages/cli/dist/ai/adapters/opencode.adapter.js, packages/cli/dist/ai/domain/composer.d.ts, packages/cli/dist/ai/domain/composer.js, packages/cli/dist/ai/domain/reader.d.ts, packages/cli/dist/ai/domain/reader.js, packages/cli/dist/ai/domain/skills-indexer.d.ts, packages/cli/dist/ai/domain/skills-indexer.js, packages/cli/dist/ai/domain/skills-scanner.d.ts, packages/cli/dist/ai/domain/skills-scanner.js, packages/cli/dist/ai/domain/templates.d.ts, packages/cli/dist/ai/domain/templates.js, packages/cli/dist/ai/domain/types.d.ts, packages/cli/dist/ai/domain/types.js, packages/cli/dist/ai/factories/provider.factory.d.ts, packages/cli/dist/ai/factories/provider.factory.js, packages/cli/dist/ai/ports/generator.port.d.ts, packages/cli/dist/ai/ports/generator.port.js, packages/cli/dist/ai/ports/prompt.port.d.ts, packages/cli/dist/ai/ports/prompt.port.js, packages/cli/dist/ai/services/ai-setup.service.d.ts, packages/cli/dist/ai/services/ai-setup.service.js, packages/cli/dist/commands/add/index.d.ts, packages/cli/dist/commands/add/index.js, packages/cli/dist/commands/ai/setup.d.ts, packages/cli/dist/commands/ai/setup.js, packages/cli/dist/commands/deploy/index.d.ts, packages/cli/dist/commands/deploy/index.js (y 3253 más)
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-25 08:22
---
Respuesta al bloqueo (2026-09-25): el intento 1 agotó los 120 turnos con el trabajo casi completo; la rama task/T-130 (2f966a1da) lo conserva. Las rutas de packages/cli/dist/ son salida de build ignorada por git y no están en la rama: no requieren acción. Para el reintento: 1) no reescribas lo ya generado, parte del estado de la rama y ve a las comprobaciones pendientes. 2) backend/src/@api/graphql.ts es un fichero generado y el intento 1 lo reformateó con Prettier (comillas y sangría): devuélvelo al formato del generador, de modo que el diff contra main solo contenga los tipos de LegalEntityContact. No pases Prettier sobre ese fichero. 3) Ejecuta los comandos desde la raíz del slot, sin cd ni cadenas con &&: el intento 1 perdió 11 turnos por permisos denegados. 4) Marca cada criterio de aceptación con su evidencia, incluidos catalyst generate sin .origin y pnpm db:check.
---

created: 2026-09-25 08:39
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/321
---

created: 2026-09-25 09:22
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
