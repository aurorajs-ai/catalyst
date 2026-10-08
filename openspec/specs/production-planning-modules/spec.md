# production-planning-modules Specification

## Purpose
TBD - created by archiving change add-production-planning-bc. Update Purpose after archive.
## Requirements
### Requirement: Reconciliación de esquemas con restauración de superficie de dominio
Los esquemas de `cliter/production-planning/` SHALL restaurar la superficie de dominio perdida frente al legacy conservando el formato moderno de catalyst (`widget`, `dateTime`, `rawSql`): `production-order-position-event.aurora.yaml` declara `accountId` (many-to-one a `IamAccount`) e `issueTypeId` (many-to-one a `issue-type`); `production-order-position.aurora.yaml` declara el campo `events` (one-to-many a `production-order-position-event`) y preserva la nota de dominio del snapshot jsonb `equipments`; `production-order-header.aurora.yaml` declara `totalProcessedWeight` (int) y `createBatch` en `excludedOperations`.

#### Scenario: Los campos restaurados existen en los tipos generados
- **WHEN** se generan los módulos y se compila el backend
- **THEN** los tipos GraphQL de `production-order-position-event` contienen `accountId` e `issueTypeId`, el de `production-order-position` contiene la relación `events`, y el de `production-order-header` contiene `totalProcessedWeight`

### Requirement: Unidad de duración documentada en segundos
Las descripciones de `duration`/`totalDuration` en `production-order-header.aurora.yaml`, `production-order-position.aurora.yaml` y `production-order-position-event.aurora.yaml` SHALL documentar la unidad como SEGUNDOS, alineadas con el código ejecutable (`Math.round((endAt-startAt)/1000)`), sin cambiar el tipo `int` ni el comportamiento.

#### Scenario: Ningún YAML documenta minutos para la duración
- **WHEN** se leen los 3 esquemas tras la reconciliación
- **THEN** las descripciones de los campos de duración citan segundos y ninguno cita minutos

### Requirement: Módulos backend generados para los 10 aggregates y el pivot
El backend SHALL exponer las operaciones CRUD estándar del generador (GraphQL y REST, con guardas `@Auth` por permiso) para `production-center`, `room`, `product`, `process`, `issue-type`, `equipment`, `equipment-format`, `production-order-header`, `production-order-position`, `production-order-position-event` y el pivot `account-production-order-position`, registrados en el wiring estándar del BC (per HR-MODULES-001, sin módulos paralelos).

#### Scenario: Compilación y arranque con los módulos registrados
- **WHEN** se ejecuta el build y los tests generados del backend
- **THEN** compilan y pasan, y `production-planning.module.ts` registra los 11 submódulos

#### Scenario: Paginación operativa de un aggregate
- **WHEN** un usuario autenticado con el permiso de acceso invoca la operación de paginación de `production-order-header`
- **THEN** recibe una respuesta paginada válida (total, rows) sin errores

### Requirement: Exclusión explícita de equipment-production-order-position
La migración SHALL NOT portar `equipment-production-order-position` (código muerto huérfano del legacy, sin YAML de origen en el historial git ni rutas/navegación que lo referencien), ni backend ni frontend.

#### Scenario: No existe rastro del módulo huérfano
- **WHEN** se completa la generación del BC
- **THEN** no existe `backend/src/@app/production-planning/equipment-production-order-position/` ni una carpeta equivalente en el frontend

### Requirement: Scaffolds de los endpoints declarativos restaurados
La generación SHALL emitir los scaffolds de los `additionalApis` restaurados — `finish-production` y `get-events-by-account` en `production-order-position-event`; `get-processes`, `close` y `get-operator-accounts` en `production-order-position` — guardados por sus permisos declarados. La lógica de negocio de estos endpoints se especifica en la capability `production-planning-production-flows`.

#### Scenario: Los scaffolds existen y compilan
- **WHEN** se generan los módulos `production-order-position-event` y `production-order-position`
- **THEN** existen los handlers/controllers/resolvers de las 5 APIs adicionales, guardados por permiso, y el proyecto compila

### Requirement: Módulos frontend generados con navegación e i18n
El frontend SHALL proporcionar las vistas list y detail generadas para los aggregates y el pivot, con rutas registradas, entradas de navegación con `id` únicos gateadas por permiso, y claves i18n resolubles en los idiomas de la app (incluidas las claves `No<EntityPlural>Found` de las listas). La navegación replica el árbol legacy (grupo colapsable con dashboard, planner, headers, events y submenú `master`); `production-order-position` y `equipment-format` tienen ruta pero no entrada de menú.

#### Scenario: Build del frontend y navegación sin ids duplicados
- **WHEN** se ejecuta `pnpm --filter aurora-front build` tras la generación
- **THEN** el build pasa y la navegación del BC no contiene dos entradas con el mismo `id`

#### Scenario: Listado sin claves i18n huérfanas
- **WHEN** se abre el listado de un módulo del BC en la app
- **THEN** todos los literales visibles resuelven traducción (ninguna clave cruda `productionPlanning.*` en pantalla)

### Requirement: Seed del bounded context, procesos, permisos y key-value
El módulo del BC SHALL declarar el bounded context `ProductionPlanning` (UUID fijo) y los permisos por módulo/operación (incluidos los accesos especiales `operatorAccounts.get`, `accountProductionOrderPosition.{create,delete}`, `planner.{access,get}`, `productionDashboard.{access,get}`) mediante un `BoundedContextDeclaration` construido desde `@app/production-planning/production-planning.seed.ts`; con IAM instalado, el colector de IAM los registra al arrancar. El seeder del BC SHALL crear los 11 `process` con IDs fijos consumidos por las constantes de `shared/process.ts` y el key-value `productionPlanning.operatorAccount.roleId` con `value: null`, sin inyectar ningún port de `@bridges/iam`. La asignación de permisos a roles es manual vía panel IAM (convención del proyecto).

#### Scenario: Seed idempotente del BC
- **WHEN** la aplicación arranca dos veces con IAM instalado
- **THEN** existen el bounded context, los 11 procesos con sus IDs fijos, los permisos y el key-value con valor nulo, y el segundo arranque no duplica registros

#### Scenario: El seeder no depende de IAM
- **WHEN** se inspecciona `backend/src/@api/production-planning/production-planning.seeder.ts`
- **THEN** inyecta `TOOLS_KEY_VALUE_SEEDER` y el handler de procesos, y no importa nada de `@bridges/iam`

### Requirement: Catálogo de reglas de negocio y CONTEXT importados
El catálogo de catalyst SHALL contener los 3 ficheros `cliter/production-planning/business-rules/{production-order-header,production-order-position,production-order-position-event}.md` con las 15 reglas `BR-PROD-*` importadas verbatim del legacy (identificadores preservados, `paths:` adaptados a catalyst), un `cliter/production-planning/CONTEXT.md` autorado (sintetizado de dominio + reglas, patrón BPP), y el índice `cliter/business-rules-index.json` regenerado.

#### Scenario: Las 15 reglas aparecen en el índice
- **WHEN** se regenera el índice con `pnpm br:generate`
- **THEN** `byId` contiene las 15 reglas `BR-PROD-HEADER-001..008`, `BR-PROD-POSITION-001..006` y `BR-PROD-EVENT-001` apuntando a los ficheros importados

### Requirement: Event status and duration are system-computed
`production-order-position-event.aurora.yaml` SHALL declare `status` and `totalDuration` as `readOnly: true`, so that both are absent from the event create and update inputs and DTOs (GraphQL and REST) and from the generated edit form, while still present in every read surface. Internal writes performed by the backend flows (create, `finish-production`, the event edit cascade) SHALL keep persisting both fields.

#### Scenario: The update contract no longer exposes status nor totalDuration
- **WHEN** a client calls the event `updateById` mutation with a `status` or `totalDuration` field
- **THEN** the GraphQL layer rejects the unknown input field and nothing is written

#### Scenario: Read surfaces still return both fields
- **WHEN** a client reads an event by id
- **THEN** the response contains its `status` and `totalDuration`

#### Scenario: finish-production still writes them
- **WHEN** an event is finished
- **THEN** its stored `status` is `DONE` and its stored `totalDuration` is the server-computed duration

### Requirement: Event edit screen presents computed fields read-only
The admin event edit screen SHALL lay out its fields with Spartan Helm primitives and SHALL:

- show the event `status` as a read-only status badge in the screen's header/toolbar row, with the same placement and colors as the campaign edit screen, instead of an editable field;
- show `totalDuration` as plain read-only text (not an input), next to the dates it derives from, formatted as `HH:MM:SS`, with an empty marker when it is null, and for a `DONE` event recompute it live on the client from the `startAt`/`endAt` being edited as a preview that is never sent to the backend;
- keep `endAt` read-only and empty for an `IN_PROGRESS` event (only the finish action closes an event) and editable, together with `startAt`, for a `DONE` event, where both are required;
- edit `totalWeight` in kilograms (the model keeps grams) with a `Kg` suffix, its width declared in the YAML (`widget.span: 4`).

#### Scenario: Status appears as a badge in the header row
- **WHEN** the user opens the edit screen of a `DONE` event
- **THEN** a status badge with the `DONE` color appears in the header row and the form contains no status input

#### Scenario: Duration preview follows the dates
- **WHEN** the user moves `endAt` of a `DONE` event ten minutes later
- **THEN** the read-only duration shows the value increased by `00:10:00` before saving, and the saved payload contains no `totalDuration`

#### Scenario: Null duration shows the empty marker
- **WHEN** the user opens an `IN_PROGRESS` event
- **THEN** the duration field shows the empty marker and `endAt` is read-only and empty

#### Scenario: Weight is entered in kilograms
- **WHEN** the user types `1,5` in the weight field
- **THEN** the field shows `1,5` with the `Kg` suffix and the saved `totalWeight` is 1500

### Requirement: An event's lot is fixed at creation
`production-order-position-event.aurora.yaml` SHALL declare `productionOrderPositionId` as `createOnly: true`, because the event edit cascade applies its deltas to the event's stored lot: moving an event would leave both lots' and campaigns' accumulators wrong.

#### Scenario: Moving an event to another lot is rejected
- **WHEN** a client calls the event `updateById` with a different `productionOrderPositionId`
- **THEN** the call answers 400 and the event, the source lot and the target lot are unchanged

### Requirement: Event and campaign lists show weights in kilograms and durations as HH:MM:SS
The event list and the campaign list SHALL render every weight column (stored in grams) as kilograms with a `Kg` suffix and every duration column (stored in seconds) as `HH:MM:SS`, empty when the value is null. The rendered label SHALL be the column value, so the screen and the export agree, and these columns SHALL NOT offer a text filter, because a typed label never matches the stored unit. The event list SHALL show `status` as the same colored badge as the event edit screen.

#### Scenario: Weight and duration cells
- **WHEN** an event or campaign row carries a weight of 1500 g and a duration of 90061 s
- **THEN** the cells show `1,5 Kg` and `25:01:01`

#### Scenario: Null values render empty
- **WHEN** the weight or the duration of a row is null
- **THEN** the cell is empty
