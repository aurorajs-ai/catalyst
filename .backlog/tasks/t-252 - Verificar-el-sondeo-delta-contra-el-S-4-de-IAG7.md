---
id: T-252
title: Verificar el sondeo delta contra el S/4 de IAG7
status: Done
assignee: []
created_date: '2026-10-08 13:59'
updated_date: '2026-10-08 14:46'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:sap-integration'
milestone: m-19
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/419'
priority: high
type: chore
ordinal: 122001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el sondeo delta de T-156 (PR #419) nunca se ha probado contra un SAP real. Los nombres de los campos de fecha y hora, su tipo OData (Edm.DateTime frente a Edm.DateTimeOffset, Edm.Time) y el solape de 600 s salen del diseño, no de medir el S/4 de IAG7. T-156 quedó en Done al mergear sus PR, con sus criterios 4 y 9 sin marcar; esta tarea los recoge.
Evidencia: T-156, criterios 4 y 9; tareas 12.4 y 12.5 de openspec/changes/archive/2026-10-08-add-sap-odata-delta-pull/tasks.md.
Bloqueo: necesita acceso al S/4 de IAG7 (SAP_CONNECTION_BASE_URL y credenciales).
Hecho cuando: una fuente BusinessPartner extrae contra el SAP real de IAG7 y la evidencia queda en la tarea.

Test command: pnpm --filter aurora-back test sap-integration
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La granularidad de fecha y hora de los campos de creación y de cambio se verifica contra el $metadata del S/4 de IAG7, y el solape configurado evita perder cambios
- [x] #2 Una fuente BusinessPartner extrae contra el SAP real de IAG7: las dos pasadas guardan filas PENDING y las marcas avanzan, con la evidencia en la tarea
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
## Evidencia medida contra el S/4 de IAG7 (2026-10-08)

Conexión: `SAP_CONNECTION_TYPE=on-premise` (Basic) contra `my422126-api.s4hana.cloud.sap`, ruta `/sap/opu/odata/sap`. Solo lectura: los GET no necesitan `X-CSRF-Token`.

### Criterio 1 — granularidad, nulos, filtros y zona horaria

- `$metadata` de `API_BUSINESS_PARTNER`, `A_BusinessPartnerType`: `CreationDate`/`LastChangeDate` son `Edm.DateTime` con `sap:display-format="Date"` (solo día); `CreationTime`/`LastChangeTime` son `Edm.Time` con `Precision="0"` (segundos). Los cuatro son nullable. Clave `BusinessPartner`: `Edm.String`, `MaxLength=10`.
- Datos (11 885 BP): 11 647 con `LastChangeDate` nulo (nunca modificados; el JSON trae `LastChangeTime = PT00H00M00S`, no `null`, y la pasada B no lo lee); 238 con fecha de cambio. 0 con fecha de cambio sin hora; 0 creaciones sin fecha u hora.
- `ne null`, `eq null` y `gt` sobre la clave string funcionan; el filtro keyset exacto de `buildDeltaFilter` devuelve la página siguiente correcta. La comparación atributo-atributo no está soportada (501 `CX_SADL_FILT_ATTR_TO_ATTR_COMP`); el extractor no la usa.
- Zona horaria: IAG7 modificó el BP 1000000; `LastChangeTime = 14:23:54` leído a las 14:24:14 UTC (16:24 CEST). SAP guarda UTC: el cambio de hora no afecta y `overlapSeconds = 600` basta. Sin cambio de valores por defecto.
- Cambio solo en tabla hija: IAG7 cambió la dirección del BP 1000000; la cabecera pasó de `14:23:54` a `14:27:58`. La pasada A recoge los cambios de dirección.

### Criterio 2 — extracción real con la fuente `BusinessPartner`

Fuente activada desde el panel (`intervalMinutes = 2`), backend local.

- Carga completa 14:41:28 → 14:41:39 UTC: 11 885 filas `PENDING` (238 pasada A + 11 647 pasada B). Marcas: A `2026-10-08 14:31:29`, B `2026-10-08 08:39:07` (BP 1012104).
- Segunda carga completa 14:42:04 → 14:42:15: la provocó un segundo guardado del formulario, abierto antes de la primera carga, que envió marcas vacías. Conforme a la spec (marcas editables desde el panel; filas append-only): un formulario antiguo solo puede retroceder la marca, nunca perder cambios.
- Ciclo incremental 14:44:04: 2 filas, `1000000` (pasada A, dentro del solape) y `1012104` (pasada B, dentro del solape); marcas sin cambio; 0 filas en `sap_sync_error`.

## Registro de ejecución

- **Modo:** supervisada — necesita credenciales del S/4 de IAG7 y cambios en SAP hechos por personas de IAG7
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** sin evidencia
<!-- SECTION:NOTES:END -->
