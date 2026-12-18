---
id: T-505
title: Adoptar las API de mailer 4 y las clases de correo en el backend
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-18T09:04:05Z'
updated_date: '2026-12-18T12:10:55Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:iam
  - bc:business-partner-portal
  - bc:tools
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/876
priority: medium
type: enhancement
ordinal: 378001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tras subir a @nestjs-modules/mailer 4 (T-479), el backend sigue con la forma de v2: sendMail() con opciones en 5 sitios, un mapeo de errores que solo mira error.code, un e2e que sustituye MailerService a mano y un puerto del buzón que exige html por un motivo que ya es falso. Además, la spec backend-mailer-templating describe el MjmlAdapter que T-479 sustituyó.

Evidencia: exploración del 2026-12-18 sobre la rama de T-479 (PR #876). Mailer 4 envía correos solo con text y sus clases de correo son compatibles con las del paquete oficial @nestjs/mail.

Hecho cuando: los 5 envíos usan send(), los dos correos con plantilla son clases de correo con la convención documentada, y specs, skill y puerto describen el comportamiento real.

Test command: pnpm --filter aurora-back test src/@app/iam/user/ src/@app/business-partner-portal/ src/@app/tools/mailbox/ src/@aurora/modules/mailer/

Files to touch:
- backend/src/@app/iam/user/application/
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
- backend/src/@app/tools/mailbox/shared/services/
- backend/src/@bridges/tools/mailbox/
- backend/test/acceptance/iam/password-reset.e2e-spec.ts
- backend/.claude/skills/catalyst-project-structure/SKILL.md
- backend/.claude/skills/catalyst-tools/SKILL.md
- openspec/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los 5 envíos del backend usan MailerService.send() y ninguno usa sendMail()
- [ ] #2 forgot-password y el aviso de BPP son clases de correo en application/mails/ o shared/mails/ según quién las envía
- [ ] #3 La convención de las clases de correo está documentada en catalyst-project-structure
- [ ] #4 toSenderError mapea los errores tipados de mailer 4 (MailerError) y un test lo comprueba
- [ ] #5 El aviso de BPP envía con idempotencyKey
- [ ] #6 ToolsMailboxOutgoingMail exige html o text (al menos uno), con el tipo comprobado por el compilador
- [ ] #7 Las specs backend-mailbox-sending, tools-mailbox-catalog y backend-mailer-templating y la skill catalyst-tools describen el comportamiento de mailer 4
- [ ] #8 Procesos y reglas de negocio de iam revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #9 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #10 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #11 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #12 Manual de iam revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #13 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #14 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #15 El e2e de password-reset usa TestMailbox como transporte del MailerService real de la aplicación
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
Decisiones del explore (2026-12-18): idempotencyKey del aviso de BPP con un UUID por llamada a notify(); el e2e de password-reset usa TestMailbox en las opciones del MailerService real, no MailerTestModule (forRootAsync no se puede sustituir y el contenedor aparte no resuelve I18nService). Regresión de T-479 incluida: toSenderError no ve el MailboxReaderError que mailer 4 envuelve en MailerError (M365/Google con secreto rechazado devuelve PROVIDER_UNAVAILABLE).
<!-- SECTION:NOTES:END -->
