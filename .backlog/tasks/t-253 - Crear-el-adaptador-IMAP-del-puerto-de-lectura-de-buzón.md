---
id: T-253
title: Crear el adaptador IMAP del puerto de lectura de buzón
status: In Progress
assignee: []
created_date: '2026-10-08 14:51'
updated_date: '2026-10-09 08:24'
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
- [ ] #1 El adaptador IMAP implementa el puerto de T-150: lista correos nuevos con sus adjuntos, marca uno como procesado o lo mueve de carpeta, y prueba la conexión
- [ ] #2 Las credenciales llegan por parámetro desde el consumidor: el adaptador no sabe qué es una sociedad
- [ ] #3 Ningún tipo de la librería IMAP sale del submódulo adaptador
- [ ] #4 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
