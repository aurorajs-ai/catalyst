## Why

El diálogo de creación/edición de `production-order-position` (el "lote") no permite hoy asignar
salas ni equipos. Los dos campos existen en el esquema y viajan en el payload
(`roomIds` en `blueprint/production-planning/production-order-position.aurora.yaml:73-81`,
`equipments` en las líneas 82-108), y ambos forman parte del modelo del formulario
(`production-order-position-form-embed.component.ts:110-129`), pero **ningún control los
renderiza**: se envían siempre con su valor inicial (`[]` y `null`).

La consecuencia es funcional, no cosmética. La regla **BR-PROD-POSITION-006** compone el catálogo
de procesos disponibles para crear un evento a partir de
`position.equipments[*].equipmentProcesses[*].id`. Sin un productor de ese snapshot, el conjunto
`E` de la regla es siempre vacío y el operario solo ve los procesos de `P ∪ N`. Es decir: la lógica
de consumo está implementada en backend y probada, pero **nadie escribe el dato que consume**.

## What Changes

- **Selector de salas (`roomIds`)** en el diálogo del lote: multi-selección sobre las salas del
  centro de producción de la campaña padre. Es un campo del esquema, así que enlaza directamente
  con Signal Forms (`[formField]="signalForm.roomIds"`).
- **Selector de combinaciones equipo × formato** condicionado al anterior: se renderiza **sólo**
  cuando hay al menos una sala seleccionada. La unidad de selección **no es el equipo, es la
  combinación equipo + formato**: un equipo con dos formatos aporta dos opciones
  ("equipo 1 (formato 1)", "equipo 1 (formato 2)"), y las dos pueden estar seleccionadas a la vez.
  Un equipo sin formatos aporta una única opción, sin sufijo. Los equipos que entran en la oferta
  son la unión de dos conjuntos, resuelta en memoria:
  - equipos `type = STATIONARY` cuyo `roomId` está entre las salas seleccionadas,
  - equipos `type = MOBILE` del centro de producción (no dependen de sala).
- **Cascada de invalidación por combinación**: al deseleccionar una sala caen las combinaciones cuyo
  equipo `STATIONARY` pertenecía a esa sala; las combinaciones de equipos `MOBILE` sobreviven porque
  no cuelgan de ninguna sala.
- **Construcción del snapshot `equipments`** en el submit del formulario: **una entrada por
  combinación seleccionada**, con la forma
  `{ equipmentId, equipmentName, equipmentFormatId, equipmentFormatName, equipmentProcesses }`.
  `equipmentProcesses` se copia desde `equipment.processes`; `equipmentFormatId` y
  `equipmentFormatName` se pueblan desde el formato de la combinación, o quedan `null` cuando el
  equipo no tiene formatos. Dos combinaciones del mismo equipo producen dos entradas con el mismo
  `equipmentId` y `equipmentFormatId` distinto.
- **Normalización del shape al guardar**: una fila real de `equipments` en base de datos arrastra
  `"__typename": "ProductionPlanningProcess"` dentro de `equipmentProcesses` — el productor anterior
  copió el objeto crudo de Apollo. Todas las entradas del snapshot, incluidas las preservadas en
  edición, se proyectan a los campos del contrato del YAML y descartan cualquier clave ajena. Se
  normalizan claves, no valores: los procesos de una entrada preservada se copian tal cual, así que
  el refresco sigue ocurriendo solo en reasignación. Efecto colateral buscado: editar un lote antiguo
  sanea su fila, sin migración de datos.
- **Fragmento GraphQL de `equipment` ampliado** con la relación `equipmentFormats { id rowId name }`.
  Hoy no se selecciona en ningún sitio del frontend (verificado): sin ella no hay formatos que
  ofrecer.
- **Tipo TypeScript propio para el snapshot**. Hoy `PositionEquipments` sólo existe como prosa en
  el YAML: el tipo generado lo declara `any` (`aurora.types.ts`, `equipments?: Maybe<Scalars['JSON']>`)
  y el modelo del formulario lo declara `string | null`. Se introduce un tipo real; no se usa `any`.
- **Una sola consulta por apertura de diálogo** para salas y otra para equipos, ambas filtradas en
  servidor sólo por `productionCenterId`. La de equipos trae procesos y formatos en el mismo viaje.
  La cascada sala → combinación se resuelve con `computed()`, sin refetch por cada cambio de
  selección.
- **Propagación del centro de producción**: nueva cadena de `input()`
  `production-order-header-detail` → `production-order-position-list` → formulario embebido. Hoy el
  centro está disponible en el detalle de la campaña (`shell.initial()`) pero no se propaga.
- **Fragmento GraphQL del lote ampliado** con `productionCenterId` dentro de la sub-selección
  `productionOrderHeader`, para que el formulario standalone (modo edición) pueda resolver el centro
  desde la campaña del propio lote.
- **Ambos gemelos** reciben la misma personalización: el formulario embebido (el que usa el diálogo
  real) y el standalone.
- Sin cambios de esquema, sin cambios de backend, sin claves i18n nuevas: `RoomIds` ("Salas") y
  `Equipments` ("Equipos") ya existen en `frontend/public/i18n/production-planning/{es,en}.json`.

## Capabilities

### New Capabilities

- `production-position-resource-assignment`: asignación de salas y de combinaciones equipo × formato
  a un lote de producción desde el diálogo de la campaña — oferta de salas por centro, oferta de
  combinaciones en cascada (STATIONARY de las salas seleccionadas ∪ MOBILE del centro, expandidos por
  formato), invalidación al deseleccionar una sala, composición y refresco del snapshot `equipments`,
  e inicialización en modo edición.

### Modified Capabilities

<!-- Los specs publicados de production-planning (`production-planning-modules`,
     `production-planning-production-flows`, `production-planning-operator-frontend`) cubren la
     generación de módulos y los flujos de eventos; ninguno describe el comportamiento del
     diálogo del lote. No hay requisitos existentes que cambien. -->

## Business rules affected

- **BR-PROD-POSITION-006** — `mantiene`. Esta regla es el **consumidor** del snapshot que este
  change empieza a producir: extrae el conjunto `E` de
  `position.equipments[*].equipmentProcesses[*].id`. El change no altera su enunciado ni su tabla de
  casos; se compromete a emitir el shape exacto documentado en el YAML (`equipmentProcesses` con
  `id`, `name`, `rowId`, `isWeightRequired`, `isEquipmentRequired`) para que las ramas `P ∪ N ∪ E`
  sigan resolviendo. Su "trade-off documentado" (el snapshot no se sincroniza si los procesos del
  equipo cambian después) queda reforzado, no contradicho.
- **BR-PROD-EQUIPMENT-001** — `mantiene`. Un `equipment` tiene siempre al menos un proceso asignado,
  de modo que `equipmentProcesses` nunca se emite como array vacío. La UI no revalida el invariante
  (es del backend); simplemente se apoya en él.

### Nuevas

- BR-PROD-POSITION en `production-planning/production-order-position` — Oferta de combinaciones
  equipo × formato asignables a un lote: STATIONARY de las salas seleccionadas ∪ MOBILE del centro
  de producción, expandidos por sus formatos (un equipo sin formatos aporta una sola combinación)
- BR-PROD-POSITION en `production-planning/production-order-position` — Refresco del snapshot
  `equipments`: sólo en reasignación; los valores de las combinaciones que permanecen seleccionadas
  se preservan tal cual, y el shape se normaliza al contrato en cada guardado

## Harness rules applicable

- **HR-BARRELS-001** — COMPLY. Las configs de salas y equipos se importan por el barrel del módulo
  (`from '../../room'`, `from '../../equipment'`), como ya hace
  `equipment/data-access/equipment.resolvers.ts:22-24`; nunca por deep-path al fichero
  `data-access/*.list-config`. Los helpers de `@aurora` se importan siempre `from '@aurora'`.
- **HR-BARRELS-002** — COMPLY (no aplicable por contenido). El change no toca ninguna superficie de
  `backend/src/@bridges/**`: no hay barrel de módulo ni sub-barrel `adapters/` implicado.
- **HR-MODES-001** — COMPLY. Solution mode: el cambio es específico a los dos campos afectados
  (`roomIds`, `equipments`) del diálogo del lote. No se toca `packages/cli`, no se añaden guards
  genéricos "por si acaso", no se generaliza a otros formularios.
- **HR-CODEGEN-001** — COMPLY. Todas las ediciones van **en sitio** sobre los ficheros generados,
  delimitadas por `#region AI customizations` / `#endregion`, siguiendo el precedente de
  `equipment/features/equipment-form.component.ts:256-278`. No se crea ningún módulo ni componente
  paralelo (eso sería el shadow-module antipattern de HR-MODULES-001). Los seis ficheros tocados
  están cubiertos por los locks del BC — los tres locks implicados son `production-order-position`,
  `production-order-header` y `equipment` —, de modo que un regen posterior deja `.origin` para
  reconciliar en vez de pisar en silencio.

## Impact

- **Frontend — ficheros generados editados en sitio** (todos con entrada en
  `blueprint/production-planning/.locks/front/`):
  - `frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/production-order-position-form-embed.component.ts`
    — los dos selectores, el `computed()` de cascada, el `effect()` de invalidación y la
    construcción del snapshot en el submit.
  - `.../production-order-position/features/production-order-position-form.component.ts` — misma
    personalización en el gemelo standalone.
  - `.../production-order-position/features/production-order-position-list.component.ts` — nuevo
    `input()` `productionCenterId`, carga de las opciones al abrir el diálogo y paso de opciones a
    ambos formularios.
  - `.../production-order-position/data-access/production-order-position.graphql.ts` —
    `productionCenterId` en la sub-selección `productionOrderHeader` del fragmento.
  - `.../production-order-header/features/production-order-header-detail.component.ts` — propaga
    `productionCenterId` al listado embebido.
  - `.../equipment/data-access/equipment.graphql.ts` — la relación
    `equipmentFormats { id rowId name }` en el fragmento `productionPlanningEquipmentFields`
    (cubierto por `blueprint/production-planning/.locks/front/equipment.lock.json`).
- **Frontend — fichero nuevo hand-written**: el tipo del snapshot y su función constructora pura
  (ubicación exacta decidida en `design.md`). No pertenece a ningún lock, así que el regen no lo
  toca.
- **Sin cambios** en: `blueprint/**` (YAML y esquemas), `backend/**`, `packages/cli/**`,
  `frontend/public/i18n/**` (las claves `RoomIds` y `Equipments` ya existen en es y en).
- **Consultas GraphQL**: se reutilizan `ROOM_LIST_CONFIG.queryGet` y `EQUIPMENT_LIST_CONFIG.queryGet`
  ya generadas, con el fragmento de equipment ampliado. Los equipos se piden con
  `constraint: { relations: { processes: true, equipmentFormats: true } }`: sin ese constraint ambas
  relaciones vuelven `null`, y eso significaría un snapshot sin procesos (rompiendo
  BR-PROD-POSITION-006 desde el lado productor) y una oferta sin formatos.
- **Radio de impacto del fragmento compartido**: ampliar `productionPlanningEquipmentFields` añade
  `equipmentFormats` a todas las consultas de equipment (listado, detalle, resolvers). El campo
  vuelve `null` mientras no se pida el constraint, así que ninguna pantalla existente cambia de
  comportamiento; el coste es un campo más en la selección.
- **Dependencias**: ninguna nueva. `MultipleSearchSelect` (`au-multiple-search-select`) ya existe en
  `@aurora/components` y satisface `FormValueControl<string[]>`, así que enlaza por `[formField]`.
- **Degradación conocida**: en el listado standalone en modo **nuevo** no hay campaña seleccionada
  y, por tanto, no hay centro de producción; los dos selectores no se renderizan. El formulario
  standalone tampoco expone hoy un control para `productionOrderHeaderId`, de modo que ese camino ya
  era incompleto antes de este change. El camino real de uso (diálogo embebido en el detalle de la
  campaña) queda completo.
