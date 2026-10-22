---
id: T-311
title: 'Cargar las reglas genéricas, los roles y la activación de scripts de IAG7'
status: In Progress
assignee: []
created_date: '2026-10-22 11:45'
updated_date: '2026-10-22 15:58'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:iag7'
milestone: m-20
dependencies:
  - T-169
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 182001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una instalación nueva de IAG7 debe arrancar con las reglas genéricas del PRD (sección 1.2), los roles de back-office y la secuencia del número de factura activa. Hoy nada de eso se puede cargar por código desde @app/iag7: faltan puertos.
Evidencia: separada de T-169 el 2026-10-22. Medido en el código: no hay puerto para guardar definiciones del motor de reglas, crear roles de IAM, asignar roles a transiciones ni activar y ejecutar migraciones y procedimientos de tools.
Hecho cuando: una instalación nueva de IAG7 arranca con esos datos cargados y una factura de prueba recorre el flujo completo.

Test command: pnpm --filter aurora-back test src/@bridges/iag7/

Files to touch:
- backend/src/@app/iag7/
- backend/src/@bridges/iag7/
- backend/src/@bridges/automation/
- backend/src/@bridges/iam/
- backend/src/@bridges/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El catálogo inicial de países, impuestos y tipos de operación está cargado con datos de ejemplo marcados como provisionales, hasta que IAG7 acuerde el catálogo real (PRD sección 8)
- [ ] #2 Las cuatro reglas genéricas del PRD están configuradas como datos, sin código nuevo en el motor
- [ ] #3 El reparto por código está cargado como una regla FORWARD_PDF por código (CF_agencyCode EQUALS código → FORWARD_PDF con sus buzones), con al menos un código de ejemplo y sin tabla de códigos (decisión de T-257)
- [ ] #4 Una factura de prueba recorre ingesta, extracción, reglas, envío simulado y archivado con esta configuración
- [ ] #5 Los roles de back-office de IAG7 (al menos revisor y administrador) están creados con sus permisos, y las transiciones manuales de la máquina de estados los usan como rol autorizado
- [ ] #6 Activa y ejecuta (run-scripts de tools) la migración 0005_create_purchase_invoice_header_invoice_number_sequence y los procedimientos business_partner_portal_set_purchase_invoice_header_invoice_number y business_partner_portal_trg_set_purchase_invoice_header_invoice_number: sin ellos falla todo insert de factura (decisión de T-147 del 2026-10-05)
- [ ] #7 El código de agencia es obligatorio solo para los proveedores que lo exigen: cada proveedor obligado tiene en su perfil de extracción (partner-extraction-field) una fila del código de agencia con isRequired true, y no hay regla del motor que repita esa comprobación (doc-12, decisión 6; T-276 pasa la factura a revisión)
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
created: 2026-10-22 11:45
---
Medido el 2026-10-22 al separarla de T-169 (exploración de solo lectura, rutas bajo backend/src):
- Reglas: la única vía de escritura es AutomationSaveRulesEngineDefinitionHandler (@app/automation/rules-engine-definition/application/save/). Las columnas citan ids aleatorios del catálogo (búsqueda por código tras el registro), exige una cuenta con permisos y sustituye la definición entera (hace falta una puerta por registro).
- Carrera en el primer arranque: el registro del motor lee las definiciones de campo personalizado una sola vez al arrancar; en una base vacía CF_agencyCode puede no existir aún cuando el cargador guarde la regla.
- Roles: solo IamBootstrapSeeder crea un rol (Administrator). No hay puerto en @bridges/iam para crear roles. El registrador de la máquina de estados escribe roleIds solo cuando la máquina no existía.
- Scripts: isActive lo controla el operador y run-scripts no lo toca; no hay puerto en @bridges/tools para activar y ejecutar.
- Criterio del perfil de extracción: los proveedores llegan con la sincronización de SAP y la lista de obligados no está en el repo.
- Catálogo: el genérico ya se siembra en todas las instalaciones (puerta de tabla vacía) y no lleva marca de provisional.
- Plantilla de equivalencia de CIF: ASSOCIATE_TO_SUPPLIER solo admite proveedores con externalId existente.
---

created: 2026-10-22 14:14
---
2026-10-22, revisión de T-169: la misma carrera del primer arranque afecta al diccionario de extracción. El seeder de campos personalizados emite sus eventos antes del commit de su transacción y el reconciliador de extraction-field corre en la misma ola de onApplicationBootstrap, así que en una base vacía las filas CUSTOM de agencyCode y locator pueden faltar hasta el segundo arranque. Afecta al criterio del perfil de extracción (isRequired del código de agencia) igual que la regla FORWARD_PDF depende de CF_agencyCode en el motor.
---

created: 2026-10-22 15:32
---
2026-10-22, medido arrancando el backend con iag7PurchaseInvoiceCustomFieldBindings contra la base compartida (sin grupos iag7 antes): en el PRIMER arranque se crearon a la vez (17:32:19) los dos grupos, las filas CUSTOM del diccionario (HEADER agencyCode, LINE locator) y los campos del motor CF_agencyCode y LINE_CF_locator. La carrera del primer arranque anotada arriba no se reprodujo en esta medición; una sola medición no prueba que no pueda ocurrir, así que no diseñar un remedio sin reproducirla antes.
---
<!-- COMMENTS:END -->
