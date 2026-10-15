---
id: T-276
title: >-
  Añadir el paso 2 de extracción: un modelo que contrasta los campos del perfil
  y los poco fiables
status: To Do
assignee: []
created_date: '2026-10-15 11:00'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-273
  - T-275
references:
  - >-
    .backlog/tasks/t-271 -
    Leer-las-facturas-de-proveedor-con-un-modelo-de-Claude-con-modo-por-lotes-opcional.md
documentation:
  - >-
    .backlog/docs/doc-12 -
    PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md
priority: high
type: feature
ordinal: 145001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el OCR del paso 1 lee mal los campos que cada proveedor pone a su manera (el localizador por línea, el código de agencia), y no conoce al proveedor. Hace falta un segundo paso que, ya identificado el proveedor, busque esos campos con su contexto.
Evidencia: PRD doc-12, decisiones 2, 3 y 8; PRD IAG7 F5 (localizador y código de agencia). El commit 86f9803e1 de la rama local task/T-271 tiene un adaptador de Claude con salida estructurada, el modo lote y el job aplazado con DelayedError, con sus tests, para reutilizar.
Hecho cuando: después de la identificación y antes del motor de reglas, un paso 2 opcional lee con un modelo los campos del perfil efectivo del proveedor y los campos con dato de confianza baja, concilia el resultado con el del paso 1 y marca las discrepancias.

Artefactos nuevos permitidos: el puerto del paso 2 con su adaptador de Anthropic (backend/src/@app/business-partner-portal/anthropic/) y su adaptador vacío, y su cola.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/
- backend/src/@config/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@config/bullmq/
- backend/src/@app/queue-manager/queue-registry.providers.ts
- cliter/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El paso 2 es un puerto propio del portal con dos adaptadores: uno de Anthropic con salida estructurada y uno vacío que deja el resultado del paso 1 tal cual; el punto de composición elige uno
- [ ] #2 El paso 2 corre después de la identificación y antes del motor de reglas, solo si el perfil efectivo tiene al menos un campo o algún campo con dato tiene una confianza por debajo de un umbral de key-value, con tests
- [ ] #3 El prompt lleva, por cada campo pedido, el contexto del diccionario y del perfil efectivo, y los valores admitidos cuando los hay
- [ ] #4 En los campos que lee, el valor del paso 2 sustituye al del paso 1; el valor del paso 1 queda en la trazabilidad y el campo se marca como discrepante cuando difieren, con tests
- [ ] #5 El adaptador de Anthropic admite modo lote con una clave de key-value; en modo lote el job se aplaza sin registrar un fallo y recoge el resultado en pasadas posteriores, con tests
- [ ] #6 Un fallo del modelo se reintenta con espera creciente; agotados los intentos, la factura queda en un estado de revisión y puede reprocesar solo el paso 2
- [ ] #7 ANTHROPIC_API_KEY se lee del .env cifrado con SOPS y sin ella el backend no arranca mientras el adaptador de Anthropic esté conectado
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
