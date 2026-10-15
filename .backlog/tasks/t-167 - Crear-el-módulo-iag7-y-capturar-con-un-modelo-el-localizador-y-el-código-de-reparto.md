---
id: T-167
title: >-
  Crear el módulo iag7 y capturar con un modelo el localizador y el código de
  reparto
status: Blocked
assignee: []
created_date: '2026-09-18 21:17'
updated_date: '2026-10-15 07:28'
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
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 45001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el localizador (por línea) y el código de reparto (por cabecera) son campos no estándar de las facturas de IAG7. Cuando el OCR no los captura, un modelo de IA debe buscarlos antes de que corra el motor de reglas. Es código de cliente: no se convierte en producto (YAGNI, decisión del propietario del 2026-09-18).
Evidencia: PRD IAG7 F5; regla de reparto del PDF por código del documento de requisitos de IAG7; el paquete openai ya está en backend/package.json sin uso.
Hecho cuando: un manejador de @app/iag7 escucha factura extraída, llama al modelo solo por los campos que el OCR no trajo y guarda los valores.

Artefactos nuevos permitidos: el módulo backend/src/@app/iag7/ con su CONTEXT.md, aprobado por el propietario el 2026-09-18. Sin YAML en cliter/, sin puerto de modelo, sin adaptadores.

Test command: pnpm --filter aurora-back test iag7

Files to touch:
- backend/src/@app/iag7/
- backend/src/app.module.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 backend/src/@app/iag7/CONTEXT.md dice qué entra (solo lo que nombra conceptos de IAG7) y qué no, y el portal no importa nada de iag7
- [ ] #2 Se verifica cómo excluye el empaquetador a lacrem y iag7 sigue la misma vía, con la evidencia en la tarea
- [ ] #3 El manejador llama al modelo solo por los campos que el OCR no trajo o trajo por debajo de un umbral de confianza leído de configuración, y los campos por línea salen de las tablas del resultado del OCR o del modelo, con tests que lo prueban
- [ ] #4 Los valores se guardan por el puerto de campos personalizados, o en meta si el plan de reserva está activo
- [ ] #5 Un fallo o una respuesta vacía del modelo no bloquea la factura: sigue el flujo sin el campo y queda en la traza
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

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-15 07:28
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-167/, y con updated_date de hace 24.0h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---
<!-- COMMENTS:END -->
