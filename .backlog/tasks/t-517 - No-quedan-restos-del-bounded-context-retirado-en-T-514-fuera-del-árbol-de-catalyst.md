---
id: T-517
title: >-
  No quedan restos del bounded context retirado en T-514 fuera del árbol de
  catalyst
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-20T21:37:59Z'
updated_date: '2026-12-21T18:48:25Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
priority: medium
type: chore
ordinal: 389001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: T-514 retiró del árbol y del histórico un bounded context de un proyecto consumidor. Fuera del árbol quedan tres restos. Este tablero es público: la tarea no nombra el proyecto ni da hashes. Los datos concretos están en la carpeta privada de copias de seguridad del propietario, fuera de cualquier repositorio.

1. Base de datos compartida de desarrollo (medido el 2026-12-20; la tabla del módulo ya está borrada):
- 7 filas en iam_permission con el prefijo del módulo retirado.
- 7 filas en iam_permission_role que las asignan a roles.
- 1 fila en iam_bounded_context para ese bounded context.
Se borran a mano, en una transacción, en este orden: iam_permission_role, iam_permission, iam_bounded_context. Sin migración: el baseline ya no crea nada de ese módulo, y una instalación nueva no tiene estas filas.

2. Repositorio público aurorajs-ai/claude-workspace: src/title.test.ts, línea 7, usa como ejemplo la ruta de un proyecto consumidor. Se cambia por un nombre ficticio, con una PR en ese repositorio. Decidir con el propietario si también se reescribe su histórico (un solo commit la introdujo).

3. Commits huérfanos de aurorajs-ai/catalyst: la primera reescritura de T-514 publicó 8219 commits que la segunda sustituyó. GitHub aún los sirve por su hash (responden 200 sin credenciales) y contienen el bounded context retirado. Solo el soporte de GitHub puede purgarlos: abrir una solicitud de borrado de datos sensibles para el repositorio, con la lista privada de commits.

Sin Test command: ningún paso cambia código de este repositorio.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La base de datos de desarrollo no tiene ninguna fila de permisos, asignaciones ni bounded context del módulo retirado
- [x] #2 claude-workspace no nombra ningún proyecto consumidor en su rama principal
- [x] #3 Decidido con el propietario si se reescribe el histórico de claude-workspace
- [x] #4 Solicitud al soporte de GitHub enviada; el cierre registra su respuesta o la comprobación de que los commits ya no se sirven
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC#1 (2026-12-20): el propietario borró las filas a mano en una transacción. Medido después con pnpm db:query: 0 permisos, 0 asignaciones y 0 bounded contexts con el prefijo del módulo retirado; 0 filas de iam_permission_role sin permiso asociado.

AC#2-#3 (2026-12-20): el propietario decidió reescribir el histórico de claude-workspace. Se rehízo el único commit que introdujo la mención (src/title.test.ts usa ahora un nombre ficticio) y el commit de release posterior, con el mismo autor, fechas y mensajes; main y la etiqueta v0.6.2 se subieron con force push. git log --all -G sobre los nombres de proyectos consumidores: 0 commits. El test de title pasa (2/2). Copia espeja previa y lista de los 2 hashes huérfanos en la carpeta privada de copias de seguridad; GitHub aún los sirve (200 sin credenciales): van en la solicitud de soporte del AC#4.

2026-12-20: en lugar de pedir al soporte de GitHub la purga de los 2 huérfanos de claude-workspace, el propietario decidió sustituir el repositorio: el anterior es ahora aurorajs-ai/claude-workspace-archive (privado) y aurorajs-ai/claude-workspace es un repositorio público nuevo con main y las 11 etiquetas del histórico limpio. Medido: los 2 hashes antiguos responden 404 sin credenciales; el actual 8935924 responde 200. El mismo método explica por qué los hashes del repositorio catalyst archivado ya dan 404 en catalyst, mientras los 8219 huérfanos de la 1.ª reescritura (force push en el mismo repositorio) siguen respondiendo 200. AC#4 sigue abierto solo para catalyst.

2026-12-20: el propietario borró aurorajs-ai/claude-workspace-archive. La única copia del histórico anterior de claude-workspace es la copia espejo de la carpeta privada de copias de seguridad (verificada con git fsck). Configuración de GitHub de catalyst medida y guardada en esa carpeta, para aplicarla si se sustituye el repositorio.

AC#4 (2026-12-21): no se envió la solicitud al soporte de GitHub; el propietario decidió sustituir el repositorio, como en claude-workspace. Pasos: copia espejo previa (3 ramas, 60 etiquetas, 51 refs de PR) en la carpeta privada; aurorajs-ai/catalyst renombrado a catalyst-archive-2 y privado; repositorio público nuevo aurorajs-ai/catalyst con la configuración medida (Dependabot alerts y security updates, secret scanning, push protection, delete_branch_on_merge, opciones de fusión, permisos de Actions read); secrets de Dependabot MIRROR_SYNC_CLIENT_ID y MIRROR_SYNC_PRIVATE_KEY (clave nueva de la app catalyst-mirror-sync); la instalación de la app cubre solo aurorajs-ai/catalyst (catalyst-archive-2 retirado a petición del propietario); push de main, las 3 ramas y las 60 etiquetas. Medido: 11 de 11 hashes huérfanos de la muestra (1 de cada 800 de la lista de 8219) responden 404; main 0f6788c responde 200. Se pierden las páginas de las 11 PR anteriores (las 10 de Dependabot las resolvió el propietario antes).

Definition of Done: #1, #2 y #4 no aplican (la tarea no declara Test command, no hay diff en este repositorio y no hay PR); #3 cumplido. El propietario ordenó el paso a Done a mano, porque no hay PR cuyo merge lo haga.

## Registro de ejecución

- **Modo:** supervisada — decisiones del propietario y acciones fuera del repositorio (base de datos, GitHub)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** sin evidencia
<!-- SECTION:NOTES:END -->
