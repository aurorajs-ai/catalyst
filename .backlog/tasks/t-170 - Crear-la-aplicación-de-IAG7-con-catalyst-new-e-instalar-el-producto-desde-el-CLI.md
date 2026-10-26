---
id: T-170
title: >-
  Paquetizar el portal de proveedores e instalarlo con catalyst add en la
  aplicación de IAG7
status: To Do
assignee: []
created_date: '2026-09-18 21:31'
updated_date: '2026-10-26 10:05'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:infra'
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
Problema: IAG7 no se entrega desde este monorepo. La estrategia del propietario (2026-09-18) es instalar los contextos de producto con el CLI en una aplicación creada con catalyst new y pasar a mano el módulo @app/iag7. La instancia limpia es T-225; esta tarea cubre la paquetización del portal de proveedores y su instalación en esa instancia.
Evidencia: PRD IAG7 sección 5.2, Setup del proyecto; F17. Separada de T-225 el 2026-09-30 a petición del propietario.
Hecho cuando: la aplicación de IAG7 existe en su propio repositorio con todos los contextos instalados por el CLI y @app/iag7 copiado, y una factura de prueba recorre el flujo completo.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El espejo del empaquetador está regenerado y lleva los contextos nuevos de producto: motor de reglas, máquina de estados y los cambios de tools, sap-integration y business-partner-portal
- [ ] #2 El espejo del empaquetador no lleva @app/iag7
- [ ] #3 El módulo @app/iag7 se copia a mano a la aplicación y la lista de pasos queda escrita en su CONTEXT.md
- [ ] #4 Una factura de prueba recorre ingesta, extracción, reglas, envío simulado y archivado en la aplicación nueva
- [ ] #5 catalyst add instala cada contexto de producto, backend y frontend, en la aplicación de T-225 sin pasos manuales no documentados
- [ ] #6 Las consideraciones del ENS aplicadas al despliegue en la VM de Azure de IAG7 están escritas en un documento del proyecto de IAG7
- [ ] #7 El portal corre en la VM de Azure de IAG7 desplegado con la pieza de T-160, sin pasos de despliegue propios del portal
- [ ] #8 El banner de siguientes pasos del instalador del portal indica, como el de production-planning, que el operador activa y ejecuta con run-scripts de tools la migración 0005_create_purchase_invoice_header_invoice_number_sequence y los procedimientos business_partner_portal_set_purchase_invoice_header_invoice_number y business_partner_portal_trg_set_purchase_invoice_header_invoice_number tras crear las tablas; sin ellos falla todo insert de factura
- [ ] #9 La lista de pasos de instalación de IAG7 incluye la configuración de los roles de back-office desde las pantallas, sin código: crear los roles en el panel de IAM con sus permisos y asignarlos en la tarjeta Roles de cada una de las siete transiciones manuales de la factura (sin roles, ninguna se puede ejecutar)
- [ ] #10 La lista de pasos de instalación de IAG7 incluye, sin código y con los datos que entregue IAG7: ajustar desde las pantallas del BC fiscal el catálogo de países e impuestos acordado (PRD sección 8), y marcar en el perfil de extracción de cada proveedor obligado (detalle del proveedor, partner-extraction-field) la fila del código de agencia con isRequired true, sin regla del motor que repita esa comprobación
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
2026-10-22, desde T-311.2 (archivada): los roles de back-office y su asignación a las transiciones manuales son configuración del cliente y ya tienen pantalla. Permisos a roles: a mano desde el panel de IAM (los seeds usan roleIds: [] a propósito). Roles de transición: tarjeta Roles del detalle de transición (state-machine-transition-detail.component.ts:126); el registrador solo los siembra al crear la máquina y respeta las ediciones del cliente (cliter/automation/CONTEXT.md:39-44). Los nombres y permisos de cada rol los acuerda IAG7 en la UAT. Criterio añadido a esta tarea por decisión del propietario.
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
<!-- COMMENTS:END -->
