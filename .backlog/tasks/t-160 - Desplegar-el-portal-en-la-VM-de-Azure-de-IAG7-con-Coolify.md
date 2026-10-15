---
id: T-160
title: Desplegar con Coolify cualquier aplicación creada con catalyst new
status: In Progress
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-15 19:34'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:infra'
milestone: m-28
dependencies: []
priority: medium
type: chore
ordinal: 38001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una aplicación creada con catalyst new no tiene forma de desplegarse. El único workflow, .github/workflows/deploy-unified.yml, despliega en Plesk con Passenger, y ese destino se retira. No hay Dockerfile, compose ni configuración de PM2.
Evidencia: medido el 2026-10-12. El backend necesita cuatro servicios: frontend, backend (PM2 sobre dist/src/main.js), PostgreSQL y Redis (BullMQ en backend/package.json).
Hecho cuando: una aplicación de catalyst new, con cualquier combinación de paquetes de catalyst add, se despliega en Coolify sobre Ubuntu sin pasos manuales no documentados.

Pieza agnóstica: no conoce el portal de proveedores ni ningún otro producto. El despliegue de un producto concreto (IAG7, production-planning) es la suma de esta pieza y del paquete de ese producto. Dónde viven los artefactos de despliegue (plantilla de catalyst new u otro sitio) se decide al empezar: si cambia la forma de la plantilla, pasa por la puerta de artefactos arquitectónicos.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Frontend, backend, PostgreSQL y Redis corren en Coolify sobre Ubuntu y reinician solos tras un reinicio del servidor
- [ ] #2 El backend arranca con pm2 start dist/src/main.js y llega a la línea de escucha
- [ ] #3 Los secretos se gestionan con SOPS o con el almacén de Coolify, nunca en claro en el repositorio
- [ ] #4 La base de datos tiene copia de seguridad programada y una restauración probada
- [ ] #5 Los artefactos de despliegue no nombran ningún contexto de producto
- [ ] #6 Una aplicación de catalyst new más catalyst add identity se despliega siguiendo solo la documentación
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-12 09:26
---
Reformulada el 2026-10-12 a petición del propietario: pieza agnóstica de producto. El despliegue del portal es T-160 + T-170. El criterio del ENS pasa a T-170 y sale la dependencia de T-170.
---

created: 2026-10-14 16:10
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-160/, y con updated_date de hace 24.2h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-10-15 11:33
---
2026-10-15: vuelve a In Progress. No era huérfana: la trabaja una sesión interactiva viva en el worktree .claude/worktrees/T-160 (rama task/T-160), con el cambio OpenSpec add-coolify-server-provisioning en la fase 9.3 (judgment-day).
---

created: 2026-10-15 19:34
---
2026-10-15: dividida en tres subtareas, una por entrega (decisión del propietario): 1) servidor + Coolify + auditoría, 2) aplicaciones vía la API de Coolify, 3) copias de seguridad. Etiquetas corregidas a tier:complex y path:sdd (cambio OpenSpec add-coolify-server-provisioning). Cada PR hija va a task/T-160; la PR de T-160 lleva las tres a main.
---
<!-- COMMENTS:END -->
