---
id: T-158
title: Descubrir el contrato de la app de BTP de IAG7 para el envío de facturas
status: Done
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-16 10:34'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iag7'
milestone: m-19
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
  - .backlog/docs/iag7/Contrato_App_BTP_Envio_Facturas_IAG7.md
priority: high
type: spike
ordinal: 36001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F12) no fija el mecanismo de envío. IAG7 confirmó el 2026-10-14 que las facturas no van a la API OData de S/4, sino a una app propia en BTP que las procesa antes de volcarlas en SAP. Su contrato tiene huecos que deciden el diseño de T-159: el acuse, la cuenta contable de cada línea, los impuestos sin código y los duplicados.
Evidencia: especificación OpenAPI pública en https://travel-invoice-test.cfapps.eu20-001.hana.ondemand.com/v3/api-docs. Tiene un único método, POST /travel/invoice, con un array de InvoiceDTO y una respuesta StandardResponse { content, lstMessage[{ messageType S|I|W|E, message }] }. El token se pide con OAuth2 client credentials (grant_type=client_credentials, response_type=token) a https://iag7-integration-suite-test.authentication.eu20.hana.ondemand.com/oauth/token. PRD IAG7 F12 y sección 7.
Hecho cuando: un documento en .backlog/docs/iag7 describe el contrato de la app con una llamada real de prueba y su respuesta, y fija el origen en el portal de cada campo del DTO.

Test command: no aplica; el spike entrega un documento, sin código.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El documento fija el contrato de POST /travel/invoice: obtención del token, forma del cuerpo (array de InvoiceDTO), formato del acuse (qué devuelve content) y formato de los errores (código HTTP y lstMessage)
- [x] #2 Incluye una llamada real de creación de factura contra el entorno QAS de IAG7, con su petición y su respuesta, sin credenciales en el documento
- [x] #3 Asigna a cada campo de InvoiceDTO, InvoicePositionDTO, InvoiceTaxDTO e InvoicePositionTaxDTO su origen en el portal (cabecera, línea, impuesto, sociedad, proveedor o campo personalizado del perfil), o lo marca como sin origen
- [x] #4 Fija de dónde sale el glAccount de cada línea, que el portal no tiene hoy
- [x] #5 Responde, con una llamada de prueba por caso, qué hace la app cuando un impuesto llega sin taxCode (solo taxPercent): (a) un 0 % exento, intracomunitario, con inversión del sujeto pasivo o de importación; (b) una retención de IRPF, que el contrato no modela; (c) un recargo de equivalencia junto a un IVA en la misma línea
- [x] #6 Fija si la app compara los importes o los recalcula, y qué hace con una reference repetida del mismo proveedor, porque de eso depende la idempotencia de T-159
- [x] #7 Fija cómo viaja una factura consolidada bajo el proveedor español asociado (supplierNumber y supplierDocument)
- [x] #8 Dice qué parte del envío es del producto (puerto en business-partner-portal, cola, estados y acuse) y qué parte es del adaptador de @app/iag7 (token, traducción a InvoiceDTO y lectura de StandardResponse)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-28 (sesión de T-124): según el equipo de SAP de IAG7, su SAP deduce el indicador de impuesto con la sociedad y el porcentaje. De las respuestas de este spike depende activar legalEntity.sendWithUnmatchedTaxes en IAG7 (T-211) y el contenido por impuesto del envío (T-159). En SAP cada indicador es soportado o repercutido (T007A-MWART), y las retenciones son otra estructura (T059P/T059Z).

2026-10-15: el destino cambia de S/4 a la app de BTP de IAG7. El SapClient ya no participa en el envío: el host y la autenticación son otros. La pregunta de T-211 sigue viva con otra forma: activar sendWithUnmatchedTaxes en IAG7 depende de qué hace la app con un impuesto sin taxCode (criterio #5). El localizador y el código de agencia, que extrae el paso 2 (T-276), van a InvoicePositionDTO.assignment y a InvoiceDTO.clientId.

2026-10-16: siete sondas reales contra QAS, todas 200 (token XSUAA 200, scope uaa.resource, 3599 s). Acuse = array con un UUID de BTP; lstMessage null si va bien. La reference repetida devuelve el mismo id (actualiza). BTP no valida en la llamada: acepta un IRPF como -15 % y un total descuadrado. Borrador del documento en .backlog/docs/iag7/Contrato_App_BTP_Envio_Facturas_IAG7.md (rama task/T-158). Pendiente del desarrollador de BTP: taxCode asignado a 0 %, recargo e IRPF; cuándo detecta el descuadre; clave del upsert; consulta de estado; campo del id para el PDF. Los criterios #5 y #6 esperan esas respuestas.

Corrección a la nota del 2026-10-15: el código de agencia NO va a InvoiceDTO.clientId. El desarrollador de BTP confirma que no usa clientId ni clientDocument; el código de agencia solo sirve en el portal para reenviar la factura por email. El localizador sí va a InvoicePositionDTO.assignment.

Evidencia de los criterios (doc-13, PR #456): #1 secciones Entorno y autenticación, Petición, Respuesta y Errores; #2 sonda 01 con petición y respuesta completas, sin credenciales; #3 tablas de origen de cada campo de cabecera y línea; #4 glAccount no se envía, BTP la determina (respuesta del desarrollador, 2026-10-15); #5 sondas 03, 04 y 05 aceptadas, el taxCode lo asigna BTP al bajar a SAP y sin código la factura no baja; el IRPF no está contemplado; #6 BTP no compara importes al recibir (sonda 07), valida después en un job; clave reference + proveedor + año, reenvío = actualización (sonda 02); #7 sección Proveedor, sociedad y consolidación; #8 tabla de división producto / @app/iag7. DoD #1 y #2 no aplican: solo documentación, fuera de PRETTIER_WORKSPACES.

## Registro de ejecución

- **Modo:** supervisada — llamadas reales al BTP de QAS de IAG7 con credenciales del cliente y respuestas de su desarrollador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #456
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-15 07:48
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-158/, y con updated_date de hace 24.0h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-10-15 11:33
---
2026-10-15: sesión interactiva viva en el worktree .claude/worktrees/T-158 (rama task/T-158). El destino del envío pasa a ser una app propia de IAG7 en BTP (POST /travel/invoice, OAuth2 client credentials contra XSUAA), no la API OData de S/4.
---

created: 2026-10-16 10:34
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
