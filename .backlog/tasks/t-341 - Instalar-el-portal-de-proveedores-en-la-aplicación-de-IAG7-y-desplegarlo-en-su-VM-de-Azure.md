---
id: T-341
title: >-
  Instalar el portal de proveedores en la aplicación de IAG7 y desplegarlo en su
  VM de Azure
status: In Progress
assignee: []
created_date: '2026-10-29T23:57:00Z'
updated_date: '2026-11-04T13:54:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:infra
milestone: m-21
dependencies:
  - T-170
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 204001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: IAG7 se entrega desde su propio repositorio (iag7-business-partner-portal, creado con catalyst new), no desde este monorepo. Falta instalar ahí los contextos de producto con catalyst add, copiar @app/iag7, probar el flujo completo y desplegar en la VM de Azure de IAG7.
Evidencia: PRD IAG7 sección 5.2 y F17. Separada de T-170 el 2026-10-30 a petición del propietario: T-170 cubre la paquetización en este monorepo y esta tarea su uso en el repositorio de IAG7.
Hecho cuando: el portal corre en la VM de IAG7 con todos los contextos instalados por el CLI y una factura de prueba recorre el flujo completo.

Test command: pnpm back:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 catalyst add instala cada contexto de producto, backend y frontend, en iag7-business-partner-portal siguiendo solo los avisos de los instaladores
- [x] #2 El módulo @app/iag7 se copia a mano a la aplicación y la lista de pasos queda escrita en su CONTEXT.md
- [x] #3 Una factura de prueba recorre ingesta, extracción, reglas, envío simulado y archivado en la aplicación nueva
- [ ] #4 Las consideraciones del ENS aplicadas al despliegue en la VM de Azure de IAG7 están escritas en un documento del proyecto de IAG7
- [ ] #5 El portal corre en la VM de Azure de IAG7 desplegado con la pieza de T-160, sin pasos de despliegue propios del portal
- [x] #6 La lista de pasos de instalación de IAG7 incluye la configuración de los roles de back-office desde las pantallas, sin código: crear los roles en el panel de IAM con sus permisos y asignarlos en la tarjeta Roles de cada una de las siete transiciones manuales de la factura (sin roles, ninguna se puede ejecutar)
- [x] #7 La lista de pasos de instalación de IAG7 incluye, sin código y con los datos que entregue IAG7: ajustar desde las pantallas del BC fiscal el catálogo de países e impuestos acordado (PRD sección 8), y marcar en el perfil de extracción de cada proveedor obligado (detalle del proveedor, partner-extraction-field) la fila del código de agencia con isRequired true, sin regla del motor que repita esa comprobación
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
AC #1 (2026-11-03): catalyst new + catalyst add business-partner-portal instalan los nueve paquetes (aurora.lock.yaml) en iag7-business-partner-portal; nest build 0 errores, backend arranca en :8080, frontend compila en :4200 y el admin inicia sesión. Única desviación: core-back ^4.5.0 -> ^6.0.0 a mano, porque la plantilla con ^6.0.0 está en la rama chore/release-core-back-6-cli-3 sin fusionar. Commit 26e7912 del proyecto.

AC #2, #6, #7 (2026-11-03): @app/iag7 y @bridges/iag7 copiados y sus tres bindings conectados en @config/business-partner-portal/business-partner-portal.providers.ts; pasos de instalación en cliter/iag7/CONTEXT.md del proyecto (pasos 7, 8 y 9 cubren #6 y #7). El código tiene CINCO transiciones manuales, no siete (business-partner-portal-purchase-invoice-header-state-machine.registration.ts:167-175); el documento sigue al código. HR-BARRELS-002-B rechazaba el import que pide el comentario del producto: corregido en PR #638 y aplicado al proyecto. Commit ce068bb del proyecto.

AC#3 verificado (2026-11-04): la factura dc7ccca2 recorrió buzón → extracción → IN_REVIEW (dudosa) → reprocesado → paso 2 (09:23:03) → reglas (APPROVED) → SENT_TO_ERP (09:23:59) → ARCHIVED (09:24:02). El usuario confirmó el PDF en el SFTP de I001, en la ruta A84523505/2025/10/1000806/I001. Con T-364 ya en IAG7, la factura dudosa con proveedor concluido pasa por el modelo sin reprocesado manual (prueba validada por el usuario).
<!-- SECTION:NOTES:END -->
