---
id: T-170
title: >-
  Paquetizar el portal de proveedores para instalarlo con catalyst add en una
  aplicación creada con catalyst new
status: Done
assignee: []
created_date: 2026-09-18 21:31
updated_date: '2026-10-30T19:34:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:infra
milestone: m-21
dependencies:
  - T-143
  - T-149
  - T-151
  - T-154
  - T-157
  - T-159
  - T-165
  - T-168
  - T-169
  - T-225
  - T-160
  - T-311
  - T-314
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 48001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: IAG7 no se entrega desde este monorepo. La estrategia del propietario (2026-09-18) es instalar los contextos de producto con el CLI en una aplicación creada con catalyst new y pasar a mano el módulo @app/iag7. Hoy catalyst add no tiene paquete para ninguno de los contextos del portal: common, storage-account, fiscal, automation, sap-integration y business-partner-portal (packages/cli/src/generator/domain/config.ts:462-489).
Evidencia: PRD IAG7 sección 5.2, Setup del proyecto; F17. Separada de T-225 el 2026-09-30 y de T-341 (instalación en IAG7 y despliegue) el 2026-10-30 a petición del propietario.
Hecho cuando: catalyst add instala cada contexto del portal en una aplicación recién creada con catalyst new, y esa aplicación compila y arranca.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El espejo del empaquetador está regenerado y lleva, backend y frontend, los contextos common, storage-account, fiscal, automation, sap-integration y business-partner-portal
- [x] #2 El espejo del empaquetador no lleva @app/iag7
- [x] #3 El catálogo de catalyst add tiene un paquete por contexto, y el banner de cada instalador declara los paquetes que deben estar instalados antes (identity, queue-manager y los contextos de los que depende)
- [x] #4 catalyst add instala cada contexto, backend y frontend, en una aplicación recién creada con catalyst new; el backend compila y arranca y el frontend compila, sin pasos manuales no documentados
- [x] #5 Los instaladores de business-partner-portal y sap-integration registran sus colas y su retención en el registro de queue-manager, para que Bull Board las muestre
- [x] #6 El banner de siguientes pasos del instalador del portal indica, como el de production-planning, que el operador activa y ejecuta con run-scripts de tools la migración 0005_create_purchase_invoice_header_invoice_number_sequence y los procedimientos business_partner_portal_set_purchase_invoice_header_invoice_number y business_partner_portal_trg_set_purchase_invoice_header_invoice_number tras crear las tablas; sin ellos falla todo insert de factura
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
Evidencia de los criterios de aceptación (rama task/T-170):
- #1: packages/cli/src/templates/backend/packages/{common,storage-account,fiscal,automation,sap-integration,business-partner-portal} y frontend/packages/{common,fiscal,automation,sap-integration,business-partner-portal}. storage-account no tiene mitad frontend en el monorepo, así que no hay nada que empaquetar en ese lado.
- #2: no existe templates/backend/application/src/@app/iag7. Las únicas menciones a iag7 son comentarios en @config/business-partner-portal/business-partner-portal.providers.ts y rutas de origen en las reglas de negocio.
- #3: packages/cli/src/generator/domain/config.ts:473-519 (un paquete por contexto). Cada banner de installers/*.ts declara los paquetes previos.
- #4: .github/workflows/scaffold-build-check.yml:169-273 instala cada paquete sobre catalyst new, compila el backend, carga su grafo de módulos y compila el frontend. Las variables de .env están en el README del scaffold (spec ampliada) y en los banners (STORAGE_ACCOUNT_PRIVATE_PATH, ANTHROPIC_API_KEY, Redis).
- #5: installers/sap-integration.ts:72 e installers/business-partner-portal.ts:378 llaman a registerQueuesInQueueRegistry (package-helpers.ts:699).
- #6: installers/business-partner-portal.ts:440-445 (paso 4 del banner: 0005_create_purchase_invoice_header_invoice_number_sequence y los dos procedimientos con run-scripts).

## Registro de ejecución

- **Modo:** supervisada — tarea compleja con decisiones de diseño del humano (un paquete por contexto, registro de colas, división en T-341)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje (división en T-170 y T-341)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #589
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-20 20:48

---

Se añade la dependencia de T-176: el criterio 3 de esta tarea exige que catalyst new funcione sin pasos manuales, y hoy un backend creado con catalyst new no compila (158 errores de nest build, medido el 2026-09-20 en T-174).

---

created: 2026-09-30 21:51

---

Se divide el 2026-09-30: la instancia limpia con catalyst new (criterios de creación, IAM base, migración y arranque) pasa a T-225. T-176 sale de las dependencias porque llega a través de T-225.

---

created: 2026-10-12 09:26

---

2026-10-12: T-160 pasa a ser la pieza de despliegue agnóstica. Esta tarea recibe el criterio del ENS y el despliegue en la VM de IAG7, y depende de T-160.

---

created: 2026-10-22 11:45

---

2026-10-22: T-169 se divide; las reglas genéricas, los roles y la activación de scripts pasan a T-311. Se añade T-311 a las dependencias porque el criterio 4 (flujo completo con reglas) la necesita.

---

created: 2026-10-22 20:41

---

2026-10-22, desde T-311.1 (archivada): la activación de la secuencia y el trigger del número de factura es una necesidad del producto, no de IAG7. Se resuelve como en production-planning: paso manual del operador en el banner del instalador (packages/cli/src/generator/packages/installers/production-planning.ts:96 decide no activar scripts automáticamente, porque dependen de las tablas que crea db:generate). Decisión del propietario en sesión interactiva; criterio añadido a esta tarea.

---

created: 2026-10-22 20:51

---

2026-10-22, desde T-311.2 (archivada): los roles de back-office y su asignación a las transiciones manuales son configuración del cliente y ya tienen pantalla. Permisos a roles: a mano desde el panel de IAM (los seeds usan roleIds: [] a propósito). Roles de transición: tarjeta Roles del detalle de transición (state-machine-transition-detail.component.ts:126); el registrador solo los siembra al crear la máquina y respeta las ediciones del cliente (blueprint/automation/CONTEXT.md:39-44). Los nombres y permisos de cada rol los acuerda IAG7 en la UAT. Criterio añadido a esta tarea por decisión del propietario.

---

created: 2026-10-22 22:11

---

2026-10-23, desde T-311.4 (archivada): el catálogo acordado y los proveedores obligados al código de agencia son datos de IAG7 que ya tienen pantalla. El catálogo genérico (países e impuestos de ES, PT e IT) ya se siembra con datos reales; marcarlo como provisional exigiría un campo nuevo sin incidente que lo pida. El perfil de extracción se edita desde el detalle del proveedor. Criterio añadido a esta tarea por decisión del propietario.

---

created: 2026-10-22 22:43

---

2026-10-23: se añade la dependencia de T-314. Sin ella ninguna factura llega a READY_TO_SEND de forma segura, así que el criterio #4 (factura de prueba de punta a punta) no se puede cumplir.

---

created: 2026-10-26 10:05

---

2026-10-26: T-256 sale de las dependencias. Se archiva sin código porque el widget de facturas pendientes de revisión no entra en el alcance del PRD IAG7 (decisión del propietario).

---

created: 2026-10-30 00:05

---

2026-10-30: se divide y se reclasifica a tier:complex y path:sdd. La exploración midió que catalyst add no tiene paquete para ninguno de los seis contextos del portal, así que esta tarea queda solo con la paquetización en este monorepo y cierra con su PR. La instalación en iag7-business-partner-portal, la factura de prueba, el ENS, el despliegue en Azure y las listas de pasos de roles y catálogo pasan a T-341, que depende de esta. Decisiones del propietario en la exploración: un paquete por contexto (no un metapaquete), queue-manager es requisito del portal y de sap-integration (dueño del único BullModule.forRootAsync), y los instaladores registran sus colas en Bull Board.

---

created: 2026-10-30T19:34:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
