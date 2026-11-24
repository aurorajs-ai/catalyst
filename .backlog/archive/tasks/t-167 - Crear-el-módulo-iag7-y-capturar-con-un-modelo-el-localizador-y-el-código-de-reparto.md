---
id: T-167
title: >-
  Crear el módulo iag7 y capturar con un modelo el localizador y el código de
  reparto
status: To Do
assignee: []
created_date: '2026-09-18 21:17'
updated_date: '2026-10-15 11:18'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iag7'
milestone: m-20
dependencies:
  - T-147
  - T-164
  - T-270
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 45001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el localizador (por línea) y el código de agencia, también llamado código de reparto (por cabecera), son campos no estándar de las facturas de IAG7. Cuando el OCR no los captura, un modelo de IA debe buscarlos antes de que corra el motor de reglas. Es código de cliente: no se convierte en producto (YAGNI, decisión del propietario del 2026-09-18).
Evidencia: PRD IAG7 F5; regla de reparto del PDF por código del documento de requisitos de IAG7; el paquete openai ya está en backend/package.json sin uso.
Hecho cuando: @app/iag7 registra una extensión del portal (T-270) cuyo needs() pide el modelo solo por los campos que el OCR no trajo o trajo por debajo del umbral, y cuyo run() guarda los valores.

Artefactos nuevos permitidos: el módulo backend/src/@app/iag7/ con su CONTEXT.md, aprobado por el propietario el 2026-09-18. Sin puerto de modelo ni adaptadores; toda tabla, API o servicio generado sale de un YAML.

Test command: pnpm --filter aurora-back test iag7

Files to touch:
- backend/src/@app/iag7/
- backend/src/app.module.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 backend/src/@app/iag7/CONTEXT.md dice qué entra (solo lo que nombra conceptos de IAG7) y qué no, y el portal no importa nada de iag7
- [ ] #2 Se verifica cómo excluye el empaquetador a lacrem y iag7 sigue la misma vía, con la evidencia en la tarea
- [ ] #3 needs() pide el modelo solo por los campos que el OCR no trajo o trajo por debajo de un umbral de confianza leído de configuración, y los campos por línea salen de las tablas del resultado del OCR o del modelo, con tests que lo prueban
- [ ] #4 Los valores se guardan por el puerto de campos personalizados, o en meta si el plan de reserva está activo
- [ ] #5 El localizador y el código de agencia son optativos para la extensión: si el modelo responde sin un dato, queda vacío y la factura sigue; un fallo del modelo se lanza para que el paso de extensión del portal reintente, con tests que lo prueban
- [ ] #6 La clave de OpenAI se lee como secreto y /security-review está ejecutado
- [ ] #7 Afinado con facturas reales de los proveedores relevantes de IAG7; la tasa de acierto medida queda en la tarea
- [ ] #8 El módulo se desarrolla y se prueba en este monorepo y está escrito para copiarse a mano a la aplicación de IAG7: no depende de nada que el CLI no instale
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
2026-10-14 — Decisiones del propietario:
- El manejador no importa nada de @app/business-partner-portal (HR-BRIDGES-003). Autorizado: el contrato del evento «factura extraída» (nombre, decorador y payload) pasa a @bridges/business-partner-portal/purchase-invoice-extraction/, con el payload ampliado con las líneas creadas (id, positionNumber) y las tablas del OCR.
- «Sin YAML en blueprint/» no es una restricción: toda tabla, API o servicio generado sale de un YAML. Esta tarea no necesita ninguno.
- El PRD (F5) no dice qué pasa sin localizador. Decisión: el localizador es obligatorio; sin él la factura va a IN_REVIEW por la vía existente (error del listener). El criterio #5 anterior («no bloquea la factura») queda sustituido.

2026-10-14 — Cambio de planes del cliente: el localizador es optativo; el código de agencia es obligatorio solo para ciertos proveedores y lo exige una regla del motor configurada en T-169, no el manejador. Un fallo del modelo se reintenta en un job: el portal necesita un paso de extensión asíncrono genérico, que se hace en T-270 (OpenSpec add-portal-async-invoice-extension). T-167 vuelve a To Do y depende de T-270; el criterio #5 queda sustituido.

2026-10-15 — Archivada por decisión del propietario: la sustituye la extracción en dos pasos de doc-12 (T-273..T-277). El localizador y el código de agencia pasan a ser datos del perfil de extracción del proveedor, y el paso 2 (T-276) reemplaza al paso de extensión. Las decisiones de esta tarea que siguen vigentes están en las notas de T-275, T-276 y T-278.
<!-- SECTION:NOTES:END -->
