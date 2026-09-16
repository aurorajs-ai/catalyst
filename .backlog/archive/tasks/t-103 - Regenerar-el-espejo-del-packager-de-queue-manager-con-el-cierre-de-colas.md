---
id: T-103
title: Regenerar el espejo del packager de queue-manager con el cierre de colas
status: To Do
assignee: []
created_date: '2026-09-16 06:15'
updated_date: '2026-09-16 06:28'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
milestone: m-9
dependencies: []
references:
  - T-101
  - 'https://github.com/avvale/aurora-catalyst/pull/229'
priority: medium
type: chore
ordinal: 91000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el arreglo de T-101 vive solo en el backend de referencia. La plantilla que el CLI instala sigue emitiendo el adaptador sin cierre, asi que cada proyecto generado hereda la fuga de sockets ioredis y su suite de aceptacion se cuelga igual. Ademas, reinstalar el paquete en este repo revertiria el arreglo.

Como se hace: la plantilla NO se edita a mano. Se genera con node scripts/packager/backend/queue-manager.mjs, que copia el arbol de backend/src/@app/queue-manager y despues neutraliza el acoplamiento con SAP: reescribe queue-registry.providers.ts con un registro vacio y borra queue-registry.spec.ts. Ambas neutralizaciones estan documentadas en la cabecera del propio script.

Precondicion: la PR 229 debe estar mergeada en main. El packager copia lo que haya en el backend, asi que correrlo antes propagaria la version sin arreglo.

Estado medido el 2026-09-16, antes de mergear la PR 229: el arbol de la plantilla esta perfectamente sincronizado con main. El adaptador es identico, cero lineas de deriva, y las unicas dos diferencias son las dos neutralizaciones descritas arriba. No hay deriva acumulada que resolver: basta volver a correr el packager.

AVISO, ejecucion supervisada. Esta tarea NO es despachable. El packager se invoca con node sobre scripts/, y el carril solo concede comandos pnpm, asi que un worker despachado la dejaria en Blocked sin poder avanzar. Mantenerla en To Do hasta trabajarla en sesion supervisada.

Nota sobre el comando de test: pnpm test:packager ejercita los tests del propio packager, no el contenido de la plantilla. Es una red de seguridad, no la prueba del cambio. La prueba real del cambio es el diff de paridad que piden los criterios 1 y 2.

Test command: pnpm test:packager

Files to touch:
- packages/cli/src/templates/backend/packages/queue-manager/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El adaptador de la plantilla lleva el hook onApplicationShutdown y su spec, iguales en sustancia a los del backend
- [ ] #2 La unica diferencia entre el arbol del backend y el de la plantilla siguen siendo las dos neutralizaciones que el packager documenta: queue-registry.providers.ts con registro vacio y queue-registry.spec.ts ausente
- [ ] #3 pnpm test:packager pasa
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
Archivada sin ejecutar. La puerta de CI Check mirror <> source drift exige que el espejo del scaffold viaje en el mismo commit que el cambio que refleja, asi que regenerar el espejo no podia ser trabajo posterior: forma parte de la PR 229. Se hizo alli con scripts/packager/publish.mjs, y los tres criterios de esta tarea quedan cumplidos en esa PR. Paridad verificada: adaptador y spec identicos a los del backend, y las dos neutralizaciones del packager intactas.
<!-- SECTION:NOTES:END -->
