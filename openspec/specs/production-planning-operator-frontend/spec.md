# production-planning-operator-frontend Specification

## Purpose
TBD - created by archiving change add-production-planning-bc. Update Purpose after archive.
## Requirements
### Requirement: Planner con asignación drag-and-drop de operarios
La vista `planner` SHALL re-implementarse en Spartan/Tailwind (no copia del markup Fuse/Material) con dos paneles: un pool de operarios buscable y un grid de positions filtrable por texto y por centro de producción. SHALL soportar drag-and-drop (Angular CDK) con tres casos — pool→card (asigna), card→pool (desasigna), card→card (mueve) — disparando `create`/`deleteById` en el servicio del pivot `account-production-order-position`. Cada position-card muestra código, ETA, estado, producto, batch, peso objetivo (`gramsToKg`), centro y progreso (`processedWeight/targetWeight`).

#### Scenario: Arrastrar un operario a un lote lo asigna
- **WHEN** el planificador arrastra un operario del pool a una position-card
- **THEN** se crea un registro en `account-production-order-position` y el operario aparece asignado en la card

#### Scenario: Filtro por centro de producción
- **WHEN** el planificador aplica un filtro de centro de producción
- **THEN** el grid muestra solo las positions de ese centro y el badge refleja el nº de filtros activos

### Requirement: Dashboard de operario con drawers y datos en tiempo real
La vista `production-dashboard` SHALL re-implementarse en Spartan/Tailwind con una lista de lotes buscable (drawer colapsable responsive), un drawer de detalle de lote y un drawer de detalle/creación de evento. Las positions SHALL cargarse por WebSocket (`positions:initial`/`positions:refresh` vía el servicio socket cliente con reconexión y auth por token) y los eventos por HTTP con un constraint que trae eventos vivos (`endAt IS NULL`) más terminados en las últimas 72h.

#### Scenario: El dashboard refleja el snapshot inicial
- **WHEN** el operario abre el dashboard y el socket recibe `positions:initial`
- **THEN** la lista de lotes se puebla con sus positions activas

#### Scenario: Refresco en vivo tras un cambio de position
- **WHEN** el socket recibe `positions:refresh`
- **THEN** la lista de lotes se actualiza sin recargar la página

### Requirement: Event-list con contador en vivo
El componente `event-list` SHALL separar los eventos `IN_PROGRESS` (con contador en vivo `MM:SS`/`HH:MM:SS` actualizado cada segundo por un único timer compartido) de los `DONE` (tarjeta con duración fija, tipo de parada, peso, fecha fin y observaciones), ordenando vivos primero (DESC por `startAt`) y luego terminados (DESC por `endAt`).

#### Scenario: Un evento activo muestra tiempo transcurrido creciente
- **WHEN** hay un evento `IN_PROGRESS` en la lista
- **THEN** su contador se incrementa cada segundo y los eventos vivos aparecen antes que los terminados

### Requirement: Formulario de evento glove-friendly
El componente de alta de evento SHALL presentar targets táctiles grandes (pensado para operarios con guantes) con selección encadenada proceso → sala (opcional) → equipo, donde el select de equipo solo se muestra si hay equipos del snapshot `position.equipments` cuyo `equipmentProcesses` incluye el proceso elegido (auto-seleccionando si hay un único match).

#### Scenario: El select de equipo aparece solo con equipos compatibles
- **WHEN** el operario elige un proceso cubierto por un único equipo del snapshot
- **THEN** el select de equipo se muestra con ese equipo auto-seleccionado

### Requirement: Flujo de finalización compartido y diálogos
El servicio `finish-event-flow` SHALL orquestar la finalización compartida por dashboard, el grid del header y el listado global de eventos: si el proceso requiere peso abre primero `weight-input-dialog` (kg → gramos), luego siempre `finish-event-dialog` (motivo de parada + incidencia/observaciones), e invoca la mutación `finish-production`. `finish-event-dialog` SHALL exigir `issueType` u observaciones cuando el motivo sea `ISSUE` (BR-PROD-EVENT-001 del lado cliente). El flujo SHALL cancelar silenciosamente en cualquier paso.

#### Scenario: Proceso con peso pide kilos antes del motivo
- **WHEN** se finaliza un evento cuyo proceso tiene `isWeightRequired=true`
- **THEN** se abre primero el diálogo de peso y después el diálogo de motivo, y al confirmar se invoca `finish-production`

#### Scenario: Incidencia exige motivo en el diálogo
- **WHEN** en `finish-event-dialog` se elige `ISSUE` sin `issueType` ni observaciones
- **THEN** el diálogo no permite confirmar hasta aportar una incidencia u observaciones

### Requirement: Pipes de dominio y directiva de kilogramos
El frontend SHALL proveer los pipes de dominio `grams-to-kg` (gramos→kg con separador configurable), `kilos-per-hour` (`(gramos*3.6)/segundos`, `''` si segundos≤0), `seconds-to-hms` (segundos→`HH:MM:SS`), `get-color-status` y `get-color-type-stop` (enum→color de chip disponible en Spartan, no colores Tailwind arbitrarios), y la directiva `kilograms-input` (`ControlValueAccessor` que guarda gramos en el FormControl y muestra/edita kilogramos, redondeando al gramo).

#### Scenario: La directiva guarda gramos y muestra kilogramos
- **WHEN** el usuario teclea `1,5` en un input con la directiva `kilograms-input`
- **THEN** el FormControl guarda `1500` (gramos) y el input muestra `1,5`

#### Scenario: kilos-per-hour evita división por cero
- **WHEN** el pipe `kilos-per-hour` recibe segundos ≤ 0
- **THEN** devuelve cadena vacía sin lanzar error

