---
id: T-204
title: >-
  El panel del operador recibe por websocket todos los cambios de sus lotes y se
  recupera tras caducar el token
status: Done
assignee: []
created_date: '2026-09-26 06:32'
updated_date: '2026-09-27 15:51'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:production-planning'
milestone: m-24
dependencies: []
references:
  - T-202
  - T-203
priority: high
type: bug
ordinal: 79001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Surgida de la revisión de websockets pedida durante T-202/T-203. El transporte es coherente (namespace /production-dashboard, eventos positions:initial/positions:refresh, sala account:<id>), pero los avisos de cambio están incompletos y el cliente no se recupera. Verificado contra el código por el orquestador:

- F1: asignar o quitar un operario en el planificador no avisa a nadie. Solo hay @OnEvent para productionOrderPosition.created/.updated (production-planning-position-live-push.subscriber.ts:38-46); productionPlanning.accountProductionOrderPosition.created/.deleted se emiten y nadie los escucha. Primer paso: medirlo en el navegador (asignar un operario y ver que su panel no cambia).
- F3: provisionar una cabecera (PENDING → PROVISIONED) no emite nada (provision handler), y es lo que mete los lotes en el conjunto vivo.
- F4: borrar un lote emite productionOrderPosition.deleted y nadie lo escucha; las cuentas hay que capturarlas ANTES del borrado.
- F5: el cliente crea auth: { token } fijo al conectar (production-dashboard-socket.service.ts:41-47); tras una reconexión con el token caducado el servidor hace disconnect(true) y socket.io-client no reintenta: el panel queda muerto con la lista congelada.
- F6: handleConnection es async sin try/catch (gateway.ts:95-110) y no hay manejador de unhandledRejection: un fallo de la consulta inicial puede tumbar el proceso.

Reportados por la revisión y pendientes de verificar: F2 (las cuentas quitadas vía accountIds en el formulario del lote no reciben aviso), F7 (cerrar, finalizar y borrar evento emiten ANTES de actualizar la cabecera), F8 (editar o borrar una cabecera no avisa).

Toca manejo de token/sesión en el socket: pasa por /security-review.

Test command: pnpm --filter aurora-back test src/@api/production-planning/production-dashboard/

Files to touch:
- backend/src/@api/production-planning/production-dashboard/
- backend/src/@app/production-planning/production-order-header/application/provision/
- backend/src/@app/production-planning/production-order-position/application/delete/
- frontend/src/app/domains/admin/apps/production-planning/production-dashboard/data-access/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Asignar o quitar un operario de un lote actualiza el panel de ese operario sin recargar (F1, y F2 si se confirma)
- [x] #2 Provisionar una cabecera muestra sus lotes en el panel de los operarios asignados sin recargar (F3)
- [x] #3 Borrar un lote lo quita del panel de los operarios que lo tenían asignado (F4)
- [x] #4 Tras una reconexión con el token caducado el panel vuelve a conectarse con el token vigente (F5)
- [x] #5 Un fallo de la consulta inicial al conectar no tumba el proceso y queda registrado (F6)
- [x] #6 F2, F7 y F8 están verificados o descartados con evidencia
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
Change OpenSpec complete-production-dashboard-live-push, archivado como 2026-09-27-complete-production-dashboard-live-push; spec vivo production-planning-realtime-dashboard sincronizado (+4 ~2 -2).

Commits en task/T-204: b6831899f propuesta; 358b26433 backend (middleware unauthorized, refreshConnectedAccounts sobre salas account:*, subscriber de 7 eventos, provision emite productionOrderHeader.updated, emisión tras la cascada en close/finish/delete-event); 812853192 cliente (auth como función, recuperación vía SessionRecoveryCoordinatorService, guarda de bucle) + CONTEXT.md; b3a078cd0 y 673a3a9ad endurecimiento de tests; 7889e2b86 verificación; 3bec43a8f archivo.

Evidencia por criterio: #1 F1/F2 subscriber accountProductionOrderPosition.created/.deleted y productionOrderPosition.updated + prueba en navegador (asignar/desasignar desde el planificador de 4283 actualiza el panel sin recargar); #2 F3 test de provision con invocationCallOrder + prueba en navegador; #3 F4 subscriber productionOrderPosition.deleted; #4 F5 6 tests del cliente + prueba en navegador con sesión directa (connect_error unauthorized -> refresco -> connect -> positions:initial; con suplantación el coordinador deshace y termina, por diseño previo); #5 F6 test del gateway (resuelve, registra con accountId, disconnect); #6 F2/F7/F8 verificados y corregidos (emisión en finally tras la cascada; productionOrderHeader.updated/.deleted suscritos).

Revisiones: conformidad con el spec OK; /security-review sin hallazgos; judgment-day dos jueces APROBADO (2 WARNING teóricos sin incidente: disconnect(true) tras fallo de snapshot sin reconexión automática, ciclo de vida de retryPending). Suites: gateway+subscriber 52, handlers 47, frontend 35; tsc limpio en ficheros tocados.

Fuera de alcance observado en la prueba: el planificador quita la etiqueta del operario aunque el servidor rechace la desasignación por permisos (sin revertir).

PR #331 a main: https://github.com/avvale/aurora-catalyst/pull/331 (incluye 0881488bf, formato del spec del gateway).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #331
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-27 15:51
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
