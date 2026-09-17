---
id: T-117
title: Emitir @ApplySchema en la plantilla de handlers de additionalApis
status: To Do
assignee: []
created_date: '2026-09-17 21:08'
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
- [ ] #3 Un módulo regenerado con un `additionalApis` de escritura rechaza con 400 al menos uno de los cinco valores que la sección 5 de doc-7 mide como aceptados hoy, con la salida del test como evidencia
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
