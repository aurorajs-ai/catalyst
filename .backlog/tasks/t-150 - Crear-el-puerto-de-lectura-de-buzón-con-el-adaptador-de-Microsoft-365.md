---
id: T-150
title: Crear el puerto de lectura de buzón con el adaptador de Microsoft 365
status: Done
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-09 07:52'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 28001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F1) lee el buzón de cada sociedad y declara la conexión a buzón pieza estandarizada del producto, reutilizable en otros clientes. No existe ninguna lectura de correo entrante en la plataforma.
Evidencia: medición del 2026-09-18, sin dependencia ni código de Graph o IMAP. PRD F1.
Hecho cuando: un consumidor inyecta el puerto, lista los correos nuevos de un buzón con sus adjuntos y marca un correo como procesado.

Va supervisada: regenera el espejo del packager, que ningún carril puede escribir. No añade dependencias: el adaptador usa fetch sobre HTTP directo (change add-mailbox-reader-port, D7).
Artefactos nuevos permitidos: el puerto de buzón en @aurora/modules/mailbox, su submódulo adaptador de Microsoft 365 (Graph API) y su enlace en @config/mailbox. El adaptador IMAP es T-253.

Test command: pnpm --filter aurora-back test src/@aurora/modules/mailbox/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El puerto lista correos nuevos con sus adjuntos, marca uno como procesado o lo mueve de carpeta, y prueba la conexión
- [x] #2 Las credenciales llegan por parámetro desde el consumidor: el puerto no sabe qué es una sociedad
- [x] #3 Ningún tipo del proveedor de correo sale del submódulo adaptador
- [x] #4 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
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
Evidencia de los criterios (change add-mailbox-reader-port):
- AC1: MailboxReaderService (backend/src/@aurora/modules/mailbox/mailbox-reader.service.ts) con listMessages, getAttachmentContent, moveMessage y testConnection; el adaptador Microsoft 365 los cubre en microsoft-365/microsoft-365-mailbox-reader.service.spec.ts. «Procesado» = mover de carpeta (decisión de diseño D4: el indicador de leído no se usa).
- AC2: MailboxConnection (dirección + secreto opaco) llega en cada llamada; ningún import de @app en @aurora/modules/mailbox ni en @config/mailbox.
- AC3: mailbox-isolation.spec.ts fija que el barrel del puerto exporta solo 4 símbolos neutros y el sub-barrel solo el servicio; se le vio fallar al reexportar ./microsoft-365.
- AC4: /security-review en contexto fresco: 0 altos y 0 medios; el bajo confirmado (errores de transporte al leer el cuerpo) corregido con tests. judgment-day con dos jueces más /code-review high: APPROVED tras tres rondas de corrección.
- DoD: pnpm --filter aurora-back test src/@aurora/modules/mailbox/ (152 tests) y src/@config/mailbox/ (3) en verde; build, back:lint, test:packager y cli:test (3618) con exit 0; Prettier limpio; hr:lint-barrels sin avisos en los ficheros del cambio (265 avisos previos ajenos).

## Registro de ejecución

- **Modo:** supervisada — decisiones de diseño con el propietario en /opsx:explore y regeneración del espejo del packager
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #425
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-09 07:52
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
