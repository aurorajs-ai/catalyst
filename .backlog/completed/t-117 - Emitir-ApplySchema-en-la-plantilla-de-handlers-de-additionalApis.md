---
id: T-117
title: Emitir @ApplySchema en la plantilla de handlers de additionalApis
status: Done
assignee: []
created_date: '2026-09-17 21:08'
updated_date: '2026-09-18 00:19'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
  - 'mode:supervised'
milestone: m-12
dependencies: []
references:
  - T-111
  - .backlog/docs/doc-7
priority: high
type: bug
ordinal: 106500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: toda API de escritura a medida nace sin validar. La plantilla de los `additionalApis` emite un `main(payload: <Bc>Update<Mod>ByIdInput | <Bc>Update<Mod>ByIdDto)` y no emite `@ApplySchema`; tampoco importa el decorador ni el `FieldSchema` del agregado. Solo las plantillas de `create`, `update` y `upsert` lo emiten. El valor del cliente llega crudo a Postgres y el tipo del YAML deja de ser un contrato.

Evidencia: medido en el spike T-111, documento `.backlog/docs/doc-7`, secciones 3 y 5. El handler de subida del portal de proveedores (`backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.ts:187-198`) reenvía `payload.supplierInvoiceDate`, `payload.supplierInvoiceAmount` y `payload.documentType` sin tocarlos. Alimentando el `sanitizeRecord` real con el `FieldSchema` real, cinco valores que ese camino persiste hoy salen rechazados por el camino decorado: una fecha con hora sobre un campo `date`, un objeto `Date`, un decimal de escala 3 sobre `decimal[12,2]`, un enum fuera de lista y un `char(3)` de cuatro caracteres. El endpoint lo alcanza una cuenta de proveedor externa.

Hecho cuando: la plantilla emite el decorador en los handlers de mutación, y un módulo regenerado rechaza con 400 un valor que hoy persiste.

Aviso: cambia el contrato de generación, así que la Puerta de Artefactos Arquitectónicos del CLAUDE.md raíz se recorre entera en la sesión que lo implemente, antes de tocar la plantilla. Por eso la tarea es supervisada y no se despacha.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/backend/additional-@app/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La plantilla `__additional_api_name__.handler.ts.eta` emite `@ApplySchema` con el `FieldSchema` del agregado y el `operation` que corresponde en los handlers de mutación, y no lo emite en los de query
- [ ] #2 El `payloadIndex` emitido es correcto cuando `hasTenant: true` desplaza los argumentos del `main()`, verificado sobre un módulo generado con y sin esa bandera
- [ ] #3 La evidencia del rechazo queda en dos pruebas, y el límite entre ambas queda escrito: el test de render demuestra que la plantilla emite el decorador, y la spec de contrato demuestra que el saneado real, sobre el `FieldSchema` real del agregado, rechaza con 400 los cinco valores que la sección 5 de doc-7 mide como aceptados hoy. El 400 de extremo a extremo sobre un módulo ya regenerado no entra aquí: este cambio no regenera ninguno, y esa prueba pertenece a T-120
- [ ] #4 La Puerta de Artefactos Arquitectónicos queda recorrida en la sesión: razón, conflicto con lo existente, impacto en el resto de la arquitectura, documentación para futuras ejecuciones y consentimiento humano explícito
- [ ] #5 Queda registrado qué módulos ya generados quedan sin decorador hasta que alguien los regenere, y dónde se apunta ese pendiente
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
El diseno de la fase propose amplia el alcance mas alla de la plantilla. Ficheros reales del cambio: la plantilla de additionalApis, un test de render en packages/cli/test/codegen/backend/, una spec de contrato en backend/src/@app/business-partner-portal/supplier-document/domain/, y el fichero additional-apis-workflow.md de la skill catalyst-handler-composer en sus dos espejos. La tarea es supervisada, asi que ninguna guarda de carril la evalua.

Registro de ejecucion. PR 256 abierta contra main desde task/T-117, dos commits. Evidencia: pnpm cli:test con 2937 tests pasando, y pnpm --filter aurora-back test sobre supplier-document con 75 pasando. Puertas recorridas: Puerta de Artefactos Arquitectonicos con consentimiento humano el 2026-09-18, dos jueces ciegos, verificador de conformidad con la delta spec, y code-review high por ser modo Framework. Sin security-review: el diff no toca autenticacion, secretos, endpoints nuevos, subidas, consultas crudas ni criptografia. Dos rondas de arreglos: la primera cerro siete hallazgos de los jueces, la segunda cerro el aviso de que el saneado reescribe valores, con el hasheo bcrypt de una clave password como caso vivo en iam/user. El AC3 se reescribio en esta sesion tras decision del responsable: la evidencia queda partida en dos pruebas y el 400 de extremo a extremo sobre un modulo regenerado pasa a T-120.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #256
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-18 00:17
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
La plantilla de additionalApis emite @ApplySchema con el FieldSchema del agregado y operation fijo a update, solo en la rama de mutacion, con un comentario guia que avisa de tres cosas: el saneado reescribe valores y una clave password se hashea con bcrypt ahi mismo, una clave que coincide con una propiedad readOnly o createOnly se rechaza con 400, y quitar el decorador es obligatorio cuando el payload es un primitivo. No se regenera ningun modulo: los 32 handlers de mutacion ya generados siguen sin decorador y su inventario vive en el design del cambio, con la regeneracion en T-120. Mergeado en la PR 256; el ciclo OpenSpec se cierra en la PR 257.
<!-- SECTION:FINAL_SUMMARY:END -->
