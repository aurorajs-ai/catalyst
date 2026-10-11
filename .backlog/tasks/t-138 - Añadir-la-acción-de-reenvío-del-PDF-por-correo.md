---
id: T-138
title: Añadir la acción de reenvío del PDF por correo
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-11 08:18'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-17
dependencies:
  - T-134
  - T-128
  - T-135
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 16001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la acción más usada del PRD IAG7 (F8) reenvía el PDF de la factura a uno o varios buzones configurados en la regla.
Evidencia: PRD IAG7 F8, ejemplos de reglas; sección 5.2, pieza de 4 h sobre Mailer.
Hecho cuando: la acción envía el fichero original como adjunto a los destinos de la regla y devuelve a qué buzones se envió.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El adjunto es el fichero original del documento recibido, leído del Storage sin exponer una URL pública
- [x] #2 El resultado de la acción lista los buzones de destino para la trazabilidad
- [x] #3 Re-evaluar la factura reenvía de nuevo el correo, como exige el PRD
- [x] #4 La acción está inscrita en la declaración de entidad de la factura que crea T-135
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
Evidencia de los criterios (PR #435):
- #1: pdf-forwarder.service.ts lee los bytes con STORAGE_ACCOUNT_FILE_MANAGER.readFile a partir del descriptor guardado y los adjunta como content; el spec comprueba que la URL del fichero no aparece en el correo.
- #2: FORWARD_PDF.execute devuelve { recipients } y el recorder lo guarda en la fila RULE_ACTION; si el envío falla, se escribe además PDF_FORWARD_FAILED con los buzones y la causa.
- #3: la evaluación no guarda estado de reenvíos anteriores; el spec comprueba que dos evaluaciones envían dos correos.
- #4: FORWARD_PDF está inscrita en la declaración registerEntity de la factura (business-partner-portal-purchase-invoice-header-rules-engine.registration.ts).

Los criterios de reparto por código se separaron a T-257 por decisión del responsable: necesitan una tabla nueva en business-partner-portal, que es un artefacto arquitectónico.

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva con /task T-138
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #435
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-02 11:33
---
Depende de T-135 por el mismo motivo que T-137: la acción se declara dentro de registerEntity de la factura.
---

created: 2026-10-11 08:18
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
