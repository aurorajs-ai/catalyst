---
id: T-150
title: Crear el puerto de lectura de buzón con el adaptador de Microsoft 365
status: In Progress
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-08 18:37'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 28001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F1) lee el buzón de cada sociedad y declara la conexión a buzón pieza estandarizada del producto, reutilizable en otros clientes. No existe ninguna lectura de correo entrante en la plataforma.
Evidencia: medición del 2026-09-18, sin dependencia ni código de Graph o IMAP. PRD F1.
Hecho cuando: un consumidor inyecta el puerto, lista los correos nuevos de un buzón con sus adjuntos y marca un correo como procesado.

Va supervisada: regenera el espejo del packager, que ningún carril puede escribir. No añade dependencias: el adaptador usa fetch sobre HTTP directo (change add-mailbox-reader-port, D7).
Artefactos nuevos permitidos: el puerto de buzón en @aurora/modules/mailbox, su submódulo adaptador de Microsoft 365 (Graph API) y su enlace en @config/mailbox. El adaptador IMAP es T-253.

Test command: pnpm --filter aurora-back test src/@aurora/modules/mailbox/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El puerto lista correos nuevos con sus adjuntos, marca uno como procesado o lo mueve de carpeta, y prueba la conexión
- [ ] #2 Las credenciales llegan por parámetro desde el consumidor: el puerto no sabe qué es una sociedad
- [ ] #3 Ningún tipo del proveedor de correo sale del submódulo adaptador
- [ ] #4 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
