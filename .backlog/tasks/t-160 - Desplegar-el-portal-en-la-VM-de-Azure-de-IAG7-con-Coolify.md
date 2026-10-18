---
id: T-160
title: Desplegar con Coolify cualquier aplicación creada con catalyst new
status: Done
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-18 17:27'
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
- [x] #1 Frontend, backend, PostgreSQL y Redis corren en Coolify sobre Ubuntu y reinician solos tras un reinicio del servidor
- [x] #2 El backend arranca con pm2 start dist/src/main.js y llega a la línea de escucha
- [x] #3 Los secretos se gestionan con SOPS o con el almacén de Coolify, nunca en claro en el repositorio
- [x] #4 La base de datos tiene copia de seguridad programada y una restauración probada
- [x] #5 Los artefactos de despliegue no nombran ningún contexto de producto
- [x] #6 Una aplicación de catalyst new más catalyst add identity se despliega siguiendo solo la documentación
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
Evidencia de los criterios (2026-10-18, PR #471 a main; entregas en #454, #459 y #469):
- #1: en el servidor público, después de `systemctl reboot`, los 11 contenedores (Coolify, PostgreSQL, Redis, backend, frontend) estaban sanos a los 33 s sin ninguna acción, y `/api/health` respondió 200 (archive/2026-10-17-add-coolify-app-deployment/design.md:629).
- #2: `pm2-runtime start dist/src/main.js` llega a `App [main:0] online` y `Nest application successfully started` (design.md:559). Es `pm2-runtime` porque `pm2 start` pasa a segundo plano y el contenedor terminaría (decisión AC2 wording, design.md:212).
- #3: SOPS cifra el `.env` del backend, el CLI lo descifra en memoria y los secretos viajan por stdin; 0 apariciones de los secretos en git, en los logs del workflow y en los muestreos de `ps` (PR #459 y design de add-coolify-backups, 9.4).
- #4: copia programada y restauración probadas (T-160.3, PR #469; design.md de add-coolify-backups, «Final run [task 9.5]»).
- #5: `product-context.test.ts` comprueba que ningún artefacto nombra un contexto de producto.
- #6: un proyecto nuevo con `catalyst new` + `catalyst add identity` se desplegó siguiendo solo la guía final (design.md:682).
- DoD: sobre la fusión con main (9119aa0db), `pnpm cli:test` 4755 en verde, 0 errores de lint; `pnpm test:packager` 345 en verde; espejo sin cambios.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #471
<!-- SECTION:NOTES:END -->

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

created: 2026-10-18 17:12
---
Bloqueado: la tarea está declarada mode:supervised — necesita una persona en sesión, nunca se despacha a un worker headless. Dos salidas: trabájala en una sesión interactiva, o quítale la etiqueta y ponle la otra en el MISMO edit — backlog task edit <id> --remove-label mode:supervised --add-label mode:headless — y vuelve a encolarla (--add-label por sí solo AÑADE, no sustituye, y dejaría las dos etiquetas mode: puestas a la vez).
---

created: 2026-10-18 17:27
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
