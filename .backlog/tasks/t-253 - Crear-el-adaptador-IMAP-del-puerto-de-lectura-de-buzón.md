---
id: T-253
title: Crear el adaptador IMAP del puerto de lectura de buzón
status: Done
assignee: []
created_date: '2026-10-08 14:51'
updated_date: '2026-10-09 12:22'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-150
references:
  - T-150
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 123001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F1) conecta el buzón de cada sociedad por Microsoft 365 (Graph API) o por IMAP. T-150 crea el puerto y el adaptador de Microsoft 365; un buzón que solo ofrece IMAP queda sin lectura.
Evidencia: PRD F1, línea «Conexión al buzón de cada sociedad (Microsoft 365 vía Graph API o IMAP)». Medición del 2026-09-18, sin dependencia ni código de IMAP.
Hecho cuando: un consumidor elige el adaptador IMAP, lista los correos nuevos de un buzón con sus adjuntos y marca un correo como procesado, con el mismo puerto de T-150.

Va supervisada: añade una dependencia a backend/package.json, que ningún carril puede tocar.
Artefactos nuevos permitidos: el submódulo adaptador IMAP del puerto de buzón. La librería IMAP y la selección del adaptador por buzón se deciden en /opsx:explore con el propietario.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El adaptador IMAP implementa el puerto de T-150: lista correos nuevos con sus adjuntos, marca uno como procesado o lo mueve de carpeta, y prueba la conexión
- [x] #2 Las credenciales llegan por parámetro desde el consumidor: el adaptador no sabe qué es una sociedad
- [x] #3 Ningún tipo de la librería IMAP sale del submódulo adaptador
- [x] #4 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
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
Versión de imapflow resuelta: 2.2.11 (publicada 2026-10-08T08:26:55Z; la 2.3.0 no cumplía las 24 h de minimumReleaseAge de pnpm 12 al instalar, 2026-10-09 10:02 UTC). Lockfile: imapflow@2.2.11.

Guarda de aislamiento observada fallando (tarea 6.1): con `export * from './imap/index.js'` en el barrel del puerto fallan 3 de 5 tests de mailbox-isolation.spec.ts (cinco exports exactos, ninguna importación de adaptador en el puerto, el barrel resuelve con imapflow lanzando). Al revertir, 5/5 en verde.

Fuera de alcance, preexistente en main: `pnpm back:lint` falla por no-unused-vars en partner-address/*-tenant.handler.ts y `pnpm hr:lint-barrels` por HR-BARRELS-004 fuera de mailbox; tsc marca microsoft-365-token-cache.spec.ts:56. Ningún fichero del diff.

## Registro de ejecución

- **Modo:** supervisada — añade una dependencia a backend/package.json, que ningún carril puede tocar
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra (reanudar la sesión tras el reinicio y aprobar el triaje de hallazgos de code-review)
- **Fallos de entorno:** reinicio del equipo a mitad de la puerta de code-review
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #429
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-09 12:10
---
Evidencia de los criterios (rama task/T-253):
- #1: ImapMailboxReaderService implementa los cuatro métodos del puerto (backend/src/@aurora/modules/mailbox/imap/imap-mailbox-reader.service.ts). Sus casos están en imap-mailbox-reader.service.spec.ts: listMessages :362, getAttachmentContent :570, moveMessage :646 y testConnection :721. El despachador de @config/mailbox enruta por connection.provider, y mailbox-reader.module.spec.ts prueba el cableado DI real: falla si se intercambian los @Inject.
- #2: las credenciales llegan solo por MailboxConnection.secret, y parseImapConnection (imap/imap-connection.ts) las lee. En imap/ no hay ninguna importación de @app.
- #3: mailbox-isolation.spec.ts (5 tests). Con un export * temporal del submódulo IMAP en el barrel del puerto fallan 3 de 5; al revertirlo pasan 5 de 5.
- #4: /security-review en contexto fresco, sin hallazgos de confianza alta. El secreto solo aporta servidor, puerto, secure, usuario y contraseña; rejectUnauthorized, STARTTLS obligatorio y logger:false son constantes.
Puertas: judgment-day con dos jueces, APPROVED tras el re-juicio. /code-review high: 10 hallazgos comprobados; 3 corregidos (test del cableado DI, servername duplicado, regla obsoleta de la skill) y 7 descartados sin incidente. Revisión fresca de esas correcciones: sin hallazgos.
DoD: tests acotados 414/414 en src/@aurora/modules/mailbox y src/@config/mailbox; build en verde; Prettier en verde; hr:lint-barrels sin violaciones en los ficheros del diff; test:packager 304/304; cli:test 3614 pasando.
---

created: 2026-10-09 12:22
---
PR mergeado: tarea completada.
---

created: 2026-10-09 12:22
---
rama task/T-253 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.
---
<!-- COMMENTS:END -->
