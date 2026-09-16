---
id: T-101
title: Hacer que la suite de aceptación termine sola en integración continua
status: Done
assignee: []
created_date: '2026-09-15 22:19'
updated_date: '2026-09-16 06:40'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies: []
references:
  - T-91
  - T-87
priority: medium
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la suite de aceptación no termina. Jest avisa de descriptores abiertos tras arrancar la aplicación completa, y en integración continua el trabajo se queda colgado.

Evidencia: verificación de conformidad de T-87, 2026-09-15. El e2e cierra la aplicación en su afterAll (biller-billing-run-reservation-index.e2e-spec.ts), así que el descriptor vivo lo deja algo que arranca con AppModule y nadie para: candidatos a medir son BullMQ, el planificador y el pool de Postgres. Ni backend/package.json ni backend/test/jest-e2e.json configuran forceExit, y deploy-unified.yml:119 corre esta suite en cada despliegue.

Contexto: esta tarea se separó de T-91 porque necesita otro comando de test. La configuración por defecto de Jest tiene rootDir src y testRegex de .spec.ts, así que no ejecuta la suite de aceptación, que vive en backend/test/ y termina en .e2e-spec.ts. Solo test:e2e la corre.

Aviso: la suite arranca la aplicación entera contra la base de datos compartida, y un slot despachado no migra al arrancar. Si el arranque falla por una migración pendiente, es motivo de needs-guidance, no de cambiar la configuración de la base de datos.

Hecho cuando: la suite de aceptación termina por sí sola, y la causa del descriptor abierto queda identificada, no tapada con forceExit.

Test command: pnpm --filter aurora-back test:e2e -- biller

Files to touch:
- backend/test/
- backend/src/@config/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La suite de aceptación termina por sí sola, sin descriptores abiertos que cuelguen la integración continua
- [x] #2 El descriptor que quedaba abierto está identificado por nombre en las notas de la tarea, con la salida de --detectOpenHandles como evidencia
- [x] #3 La suite sigue detectando un fallo real: si se rompe la lógica que cubre, falla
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
Evidencia del descriptor abierto

Causa raiz medida. El adaptador BullBoardQueueInspectorAdapter construye sus colas BullMQ a mano, fuera de BullModule.registerQueueAsync, asi que NestJS no cablea su cierre. Sus sockets ioredis sobrevivian a app.close y mantenian vivo el bucle de eventos de Jest.

Evidencia A. Recursos activos tras app.close en el afterAll del e2e, medidos con process.getActiveResourcesInfo y process._getActiveHandles mediante una sonda temporal:
- antes del arreglo: TCPSocketWrap 7 y Timeout 1. Los siete handles eran Socket ::1:6379.
- despues del arreglo: ningun socket de Redis. Solo quedan handles de stdio, que no retienen el proceso.

Evidencia B. Salida de jest --detectOpenHandles, el instrumento que pide este criterio. Informa de un unico handle, CustomGC, cargado por MjmlAdapter desde el paquete nativo css-inline. Es un falso positivo: un require puro de ese addon deja salir a Node sin problema, medido aparte. Ese instrumento no ve ninguno de los siete sockets de Redis, por eso no se conserva como bandera en jest-e2e.json: un medidor que no ve el fallo real y si acusa a un inocente cuesta mas de lo que aporta.

Resultado. La suite de aceptacion termina sola. Exit 0 en 22 segundos con el comando declarado, 3 suites y 7 tests, sin forceExit. Antes agotaba los 10 minutos de espera sin terminar.

Diseno del arreglo. El cierre vive en onApplicationShutdown y no en onModuleDestroy, porque los hooks de destroy corren antes de que dispose cierre el servidor HTTP. Es ademas la fase que usa nestjs bullmq para sus propias colas y la que ya usaba ReportEngineModule para esta misma clase de fuga. Se usa Promise.allSettled porque NestJS recorre los hooks de apagado de forma secuencial y sin try catch: un rechazo saltaria el cierre de todos los modulos posteriores.

Limite conocido. El proyecto no llama a enableShutdownHooks, asi que el hook solo corre donde alguien invoca app.close, hoy el teardown de los e2e. Un SIGTERM en produccion no cierra nada. Queda como seguimiento, fuera del alcance de esta tarea.

Verificacion. Suite unitaria completa en verde: 279 suites y 2467 tests. tsc --noEmit sin errores. Prettier y lint de barrels en verde. eslint solo arroja los dos errores que ya existen en main. Pruebas de mutacion superadas: vaciar el hook tumba 3 tests, quitar el await mata el proceso de Jest por rechazo no manejado, volver a Promise.all tumba el test de rechazo, y desalinear el indice del aviso tumba el test de alineacion.

Registro de ejecución

- **Modo:** supervisada — el intento headless murió por límite de sesión y la medición exigía correr la suite e2e completa varias veces
- **Resultado del intento 1:** Blocked (límite de sesión del carril frontier, sin defecto de la tarea)
- **Rondas de corrección:** 2 — revisor: judgment-day y code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra (decisión sobre cómo cerrar el criterio 2, cuyo instrumento resultó ciego)
- **Fallos de entorno:** cuota
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-101/intento-1 y PR 229

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (unnamed-failure)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-101/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-16 00:14
---
unnamed-failure
Rama: task/T-101
Log: .backlog/.dispatch/T-101/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-16 06:40
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
