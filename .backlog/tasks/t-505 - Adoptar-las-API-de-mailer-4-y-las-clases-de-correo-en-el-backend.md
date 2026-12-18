---
id: T-505
title: Adoptar las API de mailer 4 y las clases de correo en el backend
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-18T09:04:05Z'
updated_date: '2026-12-18T15:50:13Z'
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
- [x] #1 Los 5 envíos del backend usan MailerService.send() y ninguno usa sendMail()
- [x] #2 forgot-password y el aviso de BPP son clases de correo en application/mails/ o shared/mails/ según quién las envía
- [x] #3 La convención de las clases de correo está documentada en catalyst-project-structure
- [x] #4 toSenderError mapea los errores tipados de mailer 4 (MailerError) y un test lo comprueba
- [x] #5 ToolsMailboxOutgoingMail exige html o text (al menos uno), con el tipo comprobado por el compilador
- [x] #6 Las specs backend-mailbox-sending, tools-mailbox-catalog y backend-mailer-templating y la skill catalyst-tools describen el comportamiento de mailer 4
- [x] #7 Procesos y reglas de negocio de iam revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #9 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #10 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #11 Manual de iam revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #12 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #13 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #14 El e2e de password-reset usa TestMailbox como transporte del MailerService real de la aplicación
- [x] #15 El aviso de BPP envía sin idempotencyKey, para que mailer 4 no reintente un envío que pudo llegar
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
Decisiones del explore (2026-12-18): idempotencyKey del aviso de BPP con un UUID por llamada a notify(); el e2e de password-reset usa TestMailbox en las opciones del MailerService real, no MailerTestModule (forRootAsync no se puede sustituir y el contenedor aparte no resuelve I18nService). Regresión de T-479 incluida: toSenderError no ve el MailboxReaderError que mailer 4 envuelve en MailerError (M365/Google con secreto rechazado devuelve PROVIDER_UNAVAILABLE).

Revisión (2026-12-18): se retira idempotencyKey del aviso de BPP. Con un UUID por llamada no evitaba ningún duplicado y activaba en mailer 4 el reintento de errores ambiguos (wouldDuplicate), que bloquea notify() y puede enviar dos copias. El AC #5 original se sustituye. Pendiente sin paso de CI: el test de tipo 'correo sin cuerpo' solo lo comprueba tsc --noEmit en local.

Evidencia de los criterios (2026-12-18):
- #1: grep de MailerService.sendMail en backend/src y test sin resultados; solo quedan transporter.sendMail de nodemailer en el spec del descriptor de M365.
- #2: @app/iam/user/application/mails/iam-password-reset.mail.ts y @app/business-partner-portal/shared/mails/business-partner-portal-notice.mail.ts, registradas y con test de registro.
- #3: sección de clases de correo y rama del árbol de decisión en backend/.claude/skills/catalyst-project-structure/SKILL.md.
- #4: toSenderError en tools-mailbox-sender.service.ts; tabla de fallos con MailerService real en su spec (EAUTH, causa INVALID_CREDENTIALS, causa MAILBOX_UNREACHABLE, ECONNECTION).
- #5: unión html | text en tools-mailbox-sender.port.ts; test de tipo comprobado por tsc --noEmit (sin paso de CI).
- #6: delta specs de backend-mailbox-sending, tools-mailbox-catalog, backend-mailer-templating y backend-mail-classes; skill catalyst-tools; openspec validate --strict válido.
- #7, #8, #9: /processes:check y /business-rules:check (grupo 7) — sin cambios en iam, business-partner-portal y tools.
- #11, #12, #13: sin cambios. El diff no toca pantallas ni textos visibles; las plantillas y claves i18n de los correos no cambian; tools no tiene manual.
- #14: password-reset.e2e-spec.ts sustituye MAILER_OPTIONS por un TestMailbox y comprueba la clase con assertSent (12 tests).
- #15: business-partner-portal-notice-notification.service.ts envía sin clave; test con MailerService real: un ETIMEDOUT no se reintenta.
- Verificación: suite unitaria del backend 722 ficheros, 9220 tests; e2e password-reset y mailbox-unsaved-connection 28 tests tras fusionar main; tsc 0; test:packager 617/617.
- #10 (documentación técnica) queda para después del archivado, con catalyst-docs-from-spec.

PR #893 abierta a main.

Archivado (2026-12-18): openspec/changes/archive/2026-12-18-adopt-mailer-v4-apis; specs sincronizadas (backend-mail-classes nueva, backend-mailbox-sending, backend-mailer-templating, tools-mailbox-catalog). /business-rules:promote: sin cambios (la propuesta solo declara reglas que se mantienen).

Documentación técnica (catalyst-docs-from-spec): actualizada en aurorajs-ai/docs PR #52 (concepts/backend/mailbox.md en EN y ES: el puerto de envío acepta html, text o los dos).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #894
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-18T15:50:13Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
