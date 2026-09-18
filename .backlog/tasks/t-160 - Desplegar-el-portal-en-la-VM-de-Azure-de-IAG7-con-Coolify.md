---
id: T-160
title: Desplegar el portal en la VM de Azure de IAG7 con Coolify
status: To Do
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-09-18 21:31'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:infra'
milestone: m-21
dependencies:
  - T-170
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 38001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F17) despliega frontend, backend, PostgreSQL y Redis en contenedores con Coolify, en una máquina virtual del tenant Azure del cliente, con gestión de secretos y consideraciones del Esquema Nacional de Seguridad.
Evidencia: PRD IAG7 F17 y sección 1.2. Depende de los accesos de terceros de la sección 7.
Hecho cuando: el portal corre en la VM del cliente con HTTPS, secretos fuera del repositorio y copias de seguridad de la base de datos.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los cuatro servicios corren en Coolify y reinician solos tras un reinicio de la VM
- [ ] #2 Los secretos se gestionan con SOPS o con el almacén de Coolify, nunca en claro en el repositorio
- [ ] #3 La base de datos tiene copia de seguridad programada y una restauración probada
- [ ] #4 Las consideraciones del ENS aplicadas están escritas en un documento del proyecto
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
