---
id: T-132
title: Enviar los avisos por sociedad a los contactos suscritos
status: In Progress
assignee: []
created_date: '2026-09-18 20:30'
updated_date: '2026-09-30 07:25'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-130
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 10001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F13) envía un correo a los contactos suscritos cuando ocurre un aviso en una factura de su sociedad. Ningún contexto de la aplicación usa todavía el Mailer de la plataforma.
Evidencia: medición del 2026-09-18, ningún handler de @app llama a MailerService. PRD F13.
Hecho cuando: un servicio del portal recibe sociedad, tipo de aviso y datos de la factura, y envía el correo a los contactos activos suscritos a ese tipo.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/i18n/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El servicio envía solo a contactos activos suscritos al tipo de aviso de esa sociedad, con test que falla si se quita el filtro
- [ ] #2 Una sociedad sin contactos suscritos no produce envío ni error
- [ ] #3 Un fallo del Mailer no revierte la operación de la factura que originó el aviso
- [ ] #4 El asunto y el cuerpo del correo salen de claves i18n en español e inglés
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
