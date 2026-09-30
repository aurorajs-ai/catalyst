---
id: T-132
title: Enviar los avisos por sociedad a los contactos suscritos
status: Done
assignee: []
created_date: '2026-09-18 20:30'
updated_date: '2026-09-30 09:26'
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
- [x] #1 El servicio envía solo a contactos activos suscritos al tipo de aviso de esa sociedad, con test que falla si se quita el filtro
- [x] #2 Una sociedad sin contactos suscritos no produce envío ni error
- [x] #3 Un fallo del Mailer no revierte la operación de la factura que originó el aviso
- [x] #4 El asunto y el cuerpo del correo salen de claves i18n en español e inglés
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
Evidencia de los criterios (spec: backend/src/@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.spec.ts):
- #1: tests en :120 y :140. Filtro legalEntityId + isActive + notificationTypes contains en el servicio :50-58; quitar cualquiera de las tres cláusulas hace fallar los tests (mutación medida). contains -> arrayContains (@>) en packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts:191.
- #2: test en :161 (resuelve, no envía, no registra error).
- #3: test en :178 (el fallo de sendMail no se propaga, se registra y los demás contactos reciben el correo).
- #4: claves notice.subject/body en backend/src/i18n/{es,en}/businessPartnerPortal.json; tests en :199, :228, :259-:291 (claves en los dos idiomas con los mismos placeholders; la plantilla .mjml se renderiza en es y en).
- Decisión humana: MailerService es dependencia obligatoria (sin @Optional); el idioma sale de un nuevo langId del contacto (null -> idioma de respaldo de la plataforma).
- Verificación: 2 jueces ciegos + re-juicio APPROVED; /code-review medium sin defectos nuevos. Suite acotada 351/351 tres veces; test:packager 264/264.

PR: https://github.com/avvale/aurora-catalyst/pull/363

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #363
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-30 09:26
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
