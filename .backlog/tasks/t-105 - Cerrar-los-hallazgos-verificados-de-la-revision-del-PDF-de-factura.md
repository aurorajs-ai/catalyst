---
id: T-105
title: Cerrar los hallazgos verificados de la revision del PDF de factura
status: Done
assignee: []
created_date: '2026-09-16 08:30'
updated_date: '2026-09-16 10:43'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies: []
references:
  - T-99
priority: high
type: bug
ordinal: 100500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ocho hallazgos que dos jueces ciegos encontraron sobre la capacidad de PDF de factura de T-99, todos verificados contra el código por el orquestador. Ninguno es bloqueante; la funcionalidad entregada funciona.

1. **Estilo muerto.** `SECTION_TITLE_STYLE` nombra el estilo `'sectionTitle'`, que no se define en ninguna parte: `PdfDocumentDefinition` no declara campo `styles` y el adaptador no reenvía ninguno. Todos los títulos de sección salen en cuerpo normal, cuando el PRD 4b.1 los pide con mayor cuerpo.
2. **El IBAN enmascarado no está cubierto.** Solo se afirma sobre la salida de `billerBuildCustomerBlock` y sobre `billerMaskIban` aislado. Cambiar `customerBlock.maskedAccount` por `input.customer.iban` en el compositor dejaría la suite entera en verde y filtraría el IBAN completo en cada factura descargada. El e2e ya renderiza un PDF real: debe leer su texto y exigir la máscara presente y el IBAN crudo ausente.
3. **Tránsito huérfano descartado en silencio.** `buildDeviceSections` solo emite los tránsitos cuyo `deviceId` casa con un dispositivo de la lista, y la rama sin dispositivos ignora `transits` por completo. Su importe sí sigue en la línea del resumen. Los servicios sí tienen cajón para los no atribuibles, según el diseño D6; los tránsitos deben tenerlo igual.
4. **El 401 se trata como cualquier error.** `InvoiceDocumentService.download` construye su propia cabecera fuera de la cadena de Apollo, así que no pasa por el refresco de token, y su `catchError` colapsa todo en el mismo aviso genérico sin mirar el estado.
5. **Procedencia de revisión en el código.** Nombres de test y comentarios citan identificadores de la ronda de correcciones, que no significan nada para el siguiente lector.
6. **Comentario obsoleto.** `biller-add-amounts.function.ts` dice que `billerDerivePeriodBounds` está a su lado; se movió al shared del BC en el mismo cambio.
7. **`process.env.TZ` dentro de un `it()` es inerte** en el entorno node de jest. Dos tests dicen probar independencia de zona y no prueban nada; el anclaje real vive en `test/jest-global-setup.ts`.
8. **Nombre de fichero sin sanear** en `Content-Disposition`. El número de factura se compone con una plantilla que se lee del key-value del BC `tools`, editable en caliente. No es un vector externo, pero una comilla o un salto de línea en esa plantilla convierte la descarga en un 500.

Queda fuera, anotado como seguimiento aparte: la hora impresa depende de la zona de sesión de Postgres, que nadie fija; el orden por fecha puede invertirse en la hora repetida del cambio de hora; la segunda identidad del IVA del PRD 4b.5 no tiene test; y el ancho de las bandas se trata en T-104.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@aurora/modules/pdf/
- backend/src/@app/biller/flows/application/render-invoice-document/
- backend/src/@app/biller/billing-run/shared/functions/
- backend/src/@api/biller/flows/controllers/
- backend/test/acceptance/biller/
- frontend/src/app/domains/admin/apps/biller/invoice/data-access/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los títulos de sección se pintan con el énfasis que pide el PRD, y un test lo cubre
- [x] #2 Un test sobre el PDF renderizado exige que aparezca el IBAN enmascarado y que NO aparezca el IBAN crudo
- [x] #3 Un tránsito cuyo dispositivo no está en la lista aparece en el documento, nunca se descarta
- [x] #4 El 401 se distingue del resto de errores en la descarga del panel
- [x] #5 Ningún nombre de test ni comentario cita identificadores de rondas de revisión
- [x] #6 El nombre de fichero de la descarga se sanea antes de llegar a la cabecera
- [x] #7 Los dos tests que asignan TZ dentro de un it() se reescriben para que puedan fallar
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
## Registro de ejecución

- **Modo:** supervisada — seguimiento de T-99 en la misma sesión interactiva
- **Resultado del intento 1:** Done — sin reintentos
- **Rondas de corrección:** 1 — revisor: `judgment-day`, re-juicio del delta con un juez, cero hallazgos nuevos
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: aprobación de los ocho arreglos
- **Fallos de entorno:** 1 — un juez se colgó sin progreso durante 600 s y hubo que relanzarlo con otro modelo
- **Tiempo de ciclo:** unas dos horas
- **Fuente:** PR #233

Los ocho hallazgos venían de dos jueces ciegos sobre el trabajo de T-99, y el orquestador los verificó uno a uno contra el código antes de tocar nada. Los jueces se contradecían sobre el origen del número de factura: ganó el que reportaba el problema, medido en `biller-billing-parameter-reader.service.ts`. El de más valor fue el del IBAN: cambiar `billerMaskIban(customer.iban)` por el valor crudo dejaba 2565 tests en verde y filtraba el IBAN completo en cada factura descargada. Comprobado rompiéndolo a propósito antes y después del arreglo.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-16 10:43
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
