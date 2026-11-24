## Why

El diálogo de creación/edición de `production-order-position` (el "lote") no permite hoy asignar
**operarios**. Toda la infraestructura para hacerlo ya existe y está probada, salvo el control que
lo pinte:

- el contrato de escritura ya admite la lista de cuentas: `accountIds` está declarado tanto en
  `ProductionPlanningCreateProductionOrderPositionInput`
  (`frontend/src/app/aurora.types.ts:4753-4763`) como en
  `ProductionPlanningUpdateProductionOrderPositionByIdInput` (`aurora.types.ts:5214-5224`), y en el
  DTO del backend (`production-planning-create-production-order-position.dto.ts:70`);
- la escritura del pivote m2m está implementada en los hooks del repositorio:
  `createdAggregateHook` (`production-planning-drizzle-production-order-position.repository.ts:48-69`)
  inserta los enlaces al crear, y `updatedByIdAggregateHook` (líneas 72-121) los **reconcilia** por
  diferencia (`idsToAdd` / `idsToRemove`);
- el backend ya resuelve el catálogo de candidatos: el handler
  `production-planning-get-operator-accounts-production-order-position.handler.ts:29-39` lee la clave
  `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` por el puerto `TOOLS_KEY_VALUE_CONFIG` (sembrada en
  `production-planning.seed.ts:593`) y delega en `IProductionPlanningOperatorAccountReader`, cuyo
  adaptador consulta las cuentas por rol
  (`@bridges/iam/account/adapters/iam-operator-account-reader.adapter.ts:25-29`,
  `where: { roles: { id: { eq: roleId } } }`);
- el fragmento del lote ya trae la relación (`production-order-position.graphql.ts:64-78`,
  `accounts { id … }`), así que el modo edición tiene de dónde hidratarse.

Es decir: el back sabe **quiénes** pueden ser operarios y sabe **persistirlos**; el front no ofrece
la selección. Nadie escribe el dato. Este change cierra ese hueco.

**Hallazgo posterior a la implementación inicial (verificación en vivo): pérdida silenciosa de
operarios al editar.** Con el selector ya construido, `initial.accounts` llegaba `null` en modo
edición pese a que el fragmento lo selecciona (`production-order-position.graphql.ts:68-82`). La
hipótesis inicial fue una relación de Drizzle no declarada, pero la lectura del código la
descarta: la relación m2m `productionPlanningProductionOrderPosition.accounts → iamAccount` (a
través del pivote `productionPlanningAccountProductionOrderPosition`) **ya está declarada**, y
correctamente — es cross-BC (la cuenta vive en `iam`, no en `production-planning`), así que por
convención del proyecto vive en `backend/src/@config/drizzle/aurora-drizzle-schema.ts`
(`crossBcRelations`, líneas 205-212) y NO en el fichero por-BC `production-planning.relations.ts`,
que no puede expresar una relación hacia una tabla de otro BC. Esa entrada existe desde el commit
`b45c4dbc2` (feat inicial del BC) — no hacía falta ningún cambio de backend.

La causa real es de **composición de la query en el frontend**: "GraphQL field selection alone
does NOT trigger eager-loading; `relations` must be passed explicitly" (skill
`catalyst-field-schema`, `references/query-statement.md`). `onEdit()` en
`production-order-position-list.component.ts` pedía `constraint: { relations: {
productionOrderHeader: true } }` para resolver el centro del formulario standalone, pero nunca pidió
`accounts: true` — así que Drizzle nunca cargaba esa relación aunque el fragmento la seleccione, y
`accounts` volvía `null` sin error (el campo es nullable, `aurora.types.ts:4971`). El arreglo es de
una línea: añadir `accounts: true` al mismo objeto de relaciones.

**Por qué importaba de verdad.** El formulario inicializa `accountIds: initialAccountIds(null) →
[]` cuando `initial.accounts` es `null`, y hasta este change el `submit()` enviaba `accountIds` tal
cual — un array vacío. `updatedByIdAggregateHook`
(`production-planning-drizzle-production-order-position.repository.ts:72-121`) reconcilia contra
lo recibido: un array vacío significa "desasignar a todos". Resultado: **cualquier edición de un
lote con operarios ya asignados los borraba en silencio**, sin que el usuario tocase el selector.
Este change añade también la guarda defensiva descrita más abajo para que el envío nunca dependa de
que el catálogo/la relación estén disponibles.

## What Changes

- **Selector de operarios (`accountIds`)** en el diálogo del lote: multi-selección sobre
  `au-multiple-search-select`, en **los dos formularios gemelos** — el embebido
  (`production-order-position-form-embed.component.ts`, el que usa el diálogo real) y el standalone
  (`production-order-position-form.component.ts`).
- **Oferta = las cuentas IAM con el rol de operario**, resuelta por el backend ya existente. El
  frontend no filtra por rol ni conoce el rol: pide la lista y la pinta.
- **Documento GraphQL propio del módulo del lote** para esa consulta, declarado como documento
  estático hand-written en `production-order-position.graphql.ts` con la forma **real** del schema,
  que **no admite argumentos**
  (`productionPlanningGetOperatorAccountsProductionOrderPosition: [ProductionPlanningOperatorAccount]!`,
  `aurora.types.ts:5476`). Se declara en vez de reutilizarse porque la consulta generada
  `getOperatorAccountsProductionOrderPositionQuery` **ya no existe**: la eliminó el change
  `static-graphql-documents` por tener forma ficticia, y el comentario de las líneas 210-217
  documenta ese borrado — se actualiza para que refleje el estado nuevo. **No** se importa el
  documento del módulo `planner` (`planner/data-access/planner.graphql.ts:50-60`): cada módulo es
  dueño de sus documentos.
- **Etiqueta de la opción**: `name surname (username)`, compuesta a partir de los campos que
  devuelve el DTO (`id`, `username`, `email`, `name`, `surname`; `aurora.types.ts:4854-4861`). Es
  **concatenación de datos, no texto de interfaz**: lleva test y no lleva i18n, mismo criterio que
  la etiqueta `equipo (formato)` del change anterior.
- **Inicialización en modo edición** desde `initial.accounts[].id`. El fragmento ya selecciona
  `accounts`, así que **no hay cambio de fragmento** para esto.
- **Carga perezosa y memoizada del catálogo** en el dueño del diálogo
  (`production-order-position-list.component.ts`): una sola consulta en la primera apertura del
  diálogo, reutilizada en las siguientes. A diferencia de salas y equipos, el catálogo de operarios
  es **global** — no depende del centro de producción —, así que no se re-consulta al cambiar de
  lote ni de campaña.
- **Puerta de catálogo vacío**: si la clave de configuración falta o está inactiva el backend
  devuelve `[]` (comportamiento explícito del handler, no un error), y entonces el selector no se
  renderiza — coherente con las puertas que ya tiene el diálogo para salas y equipos.
- **El payload no se toca más de lo necesario**: `accountIds` viaja tal cual al input de
  creación/actualización, que lo declara. **No** se elimina del payload (al contrario que la clave
  auxiliar `equipmentSelectionKeys`, que no está en el contrato), y **no** se añade lógica de
  pivote en el frontend: la reconciliación es de los hooks del repositorio.
- **Sin claves i18n nuevas**: `production-planning.production-order-position.Accounts` ya existe en
  los dos idiomas — "Operarios" / "Operators"
  (`frontend/public/i18n/production-planning/{es,en}.json:155`).
- **Operarios opcionales**: el pivote es nullable, así que no se añade validación de obligatoriedad.
- **Fix de hidratación en edición**: `onEdit()` en `production-order-position-list.component.ts`
  gana `accounts: true` en el `constraint.relations` que ya pedía `productionOrderHeader: true` —
  sin este cambio `initial.accounts` llega `null` (ver Why). No requiere ningún cambio de backend:
  la relación de Drizzle ya estaba correctamente declarada como cross-BC en
  `aurora-drizzle-schema.ts`.
- **Guarda defensiva "catálogo vacío no toca el pivote"**: en los dos formularios gemelos, el
  `submit()` omite la clave `accountIds` del payload cuando el catálogo de operarios está vacío
  (`operatorOptions().length === 0`, selector oculto) — el usuario no pudo haber tocado un campo que
  no ve, así que no se reenvía. En modo creación además se omite si no hay selección, aunque el
  catálogo esté disponible; en modo edición con catálogo disponible se envía siempre, selección
  vacía incluida (permite "deseleccionar a todos" como operación explícita).

## Capabilities

### New Capabilities

<!-- Ninguna. La asignación de recursos a un lote desde el diálogo de la campaña ya es una
     capacidad publicada; los operarios son un tercer recurso dentro de ella, no una capacidad
     nueva. -->

### Modified Capabilities

- `production-position-resource-assignment`: la capacidad publicada cubre hoy la asignación de
  **salas** y de **combinaciones equipo × formato** a un lote. Gana los requisitos de la asignación
  de **operarios**: oferta acotada al rol configurado, etiqueta de la opción, inicialización en
  edición, puerta de catálogo vacío, una sola consulta memoizada por sesión de listado y
  persistencia vía `accountIds`. Los requisitos existentes de salas y equipos **no cambian**.

## Business rules affected

- **BR-PROD-POSITION-006** — `mantiene`. Compone el catálogo de procesos disponibles para crear un
  evento a partir del snapshot `equipments`. Este change no toca `equipments` ni el conjunto `E`; la
  asignación de operarios es ortogonal.
- **BR-PROD-POSITION-007** (oferta de combinaciones de equipos asignables) y
  **BR-PROD-POSITION-008** (refresco del snapshot solo en reasignación) — `mantiene` las dos. Son
  las reglas del selector de equipos del change anterior; el selector de operarios se añade al lado
  sin alterar su oferta, su cascada ni su snapshot.

Ninguna regla del catálogo documenta hoy la oferta de operarios: una búsqueda de
`operari|account|operator` sobre `blueprint/production-planning/business-rules/*.md` solo devuelve una
mención en prosa de `production-order-header.md:733`, ajena a esto. No hay contradicción que
resolver.

### Nuevas

- BR-PROD-POSITION en `production-planning/production-order-position` — Oferta de operarios
  asignables a un lote: las cuentas IAM que ostentan el rol configurado en la clave
  `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` del key-value de `tools`, con catálogo vacío (y por tanto
  sin oferta) cuando la clave falta o está inactiva; la validación cubre la **oferta**, no la
  entrada: el backend no comprueba que los `accountIds` recibidos ostenten el rol

## Harness rules applicable

- **HR-CODEGEN-001** — COMPLY (`blocking`; gobierna `frontend/src/app/**`). Las cuatro ediciones van
  **en sitio** sobre ficheros generados, delimitadas por `#region AI customizations` /
  `#endregion`, y los cuatro tienen entrada en
  `blueprint/production-planning/.locks/front/production-order-position.lock.json` (verificado fichero
  a fichero: `data-access/production-order-position.graphql.ts`,
  `features/production-order-position-form-embed.component.ts`,
  `features/production-order-position-form.component.ts`,
  `features/production-order-position-list.component.ts`). Un regen posterior deja `.origin` para
  reconciliar en vez de pisar en silencio. No se crea ningún módulo ni componente paralelo.
- **HR-BARRELS-001** — COMPLY (`informational`; gobierna
  `frontend/src/app/domains/admin/apps/**`). Lo compartido entre los dos gemelos vive en
  `data-access/` y se importa por **ruta relativa intra-módulo**
  (`../data-access/production-order-position.derive`), nunca por el barrel generado
  `data-access/index.ts` — que el regen reescribiría perdiendo el export —, exactamente como ya
  hacen los formularios con `production-order-position.derive` y `use-equipment-selection`. Los
  activos de `@aurora` se importan `from '@aurora'`.
- **HR-BARRELS-002** — COMPLY (no aplicable por contenido). El change no toca ninguna superficie de
  `backend/src/@bridges/**`.
- **HR-MODES-001** — COMPLY (`informational`; gobierna `frontend/src/app/**`). Solution mode: el
  cambio se limita al campo afectado (`accountIds`) del diálogo del lote. No se toca
  `packages/cli`, no se generaliza a otros formularios, no se añaden guardas "por si acaso".

Nota para quien implemente: **HR-ACL-001 no gobierna el frontend** — sus `paths` son
`backend/src/@app/**` y `backend/src/@bridges/**`. El `as unknown as
ProductionPlanningProductionOrderPosition` que ya existe en el `submit()` de los dos formularios
generados queda fuera de su alcance, y el content-guard no bloquea escrituras ahí.

## Impact

- **Frontend — ficheros generados editados en sitio** (los cuatro con entrada en el lock del módulo):
  - `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.graphql.ts`
    — documento estático de la consulta de operarios y actualización del comentario de las líneas
    210-217.
  - `.../production-order-position/features/production-order-position-form-embed.component.ts` —
    `input()` de opciones, `accountIds` en el modelo, el `hlm-field` con
    `au-multiple-search-select` y la puerta de catálogo vacío.
  - `.../production-order-position/features/production-order-position-form.component.ts` — la misma
    personalización en el gemelo standalone.
  - `.../production-order-position/features/production-order-position-list.component.ts` — carga
    perezosa memoizada del catálogo, paso de opciones a los dos formularios, y el fix de
    hidratación: `onEdit()` añade `accounts: true` al `constraint.relations` que ya pedía
    `productionOrderHeader: true` (ver Why — sin esto `initial.accounts` llega `null`).
- **Guarda defensiva en los dos formularios gemelos** (mismos ficheros del lock, misma región
  `#region AI customizations`): el `submit()` omite `accountIds` del payload cuando el catálogo de
  operarios está vacío — ver Why y What Changes.
- **Sin cambios en `backend/**`**: la relación de Drizzle que la hipótesis inicial daba por
  ausente ya estaba correctamente declarada, cross-BC, en
  `backend/src/@config/drizzle/aurora-drizzle-schema.ts` (`crossBcRelations`, desde el commit
  `b45c4dbc2`). Verificado leyendo el fichero y su historial de git; no hay diff de backend en este
  change.
- **Frontend — lógica pura añadida** a
  `.../production-order-position/data-access/production-order-position.derive.ts` (fichero
  hand-written existente, sin imports de Angular) y su suite
  `production-order-position.derive.spec.ts`. No pertenece a ningún lock, así que el regen no lo
  toca.
- **Tipos GraphQL**: `pnpm --filter aurora-front graphql:types` debe regenerarse tras añadir el
  documento (codegen escanea `src/**/*.{graphql,widgets}.ts`, `frontend/codegen.ts`). El nombre de
  la operación debe ser único en todo el frontend: `ProductionPlanningGetOperatorAccountsForPlanner`
  ya está tomado por el módulo `planner`.
- **Sin cambios** en: `backend/**`, `blueprint/**` (YAML, esquemas, locks), `packages/cli/**`,
  `frontend/public/i18n/**` (la clave `Accounts` ya existe en es y en).
- **Dependencias**: ninguna nueva. `au-multiple-search-select` ya se usa en este mismo formulario
  para salas y equipos.
- **Límite conocido, declarado y NO resuelto aquí**: el backend filtra por rol la **oferta** de
  candidatos, pero **no valida** que los `accountIds` recibidos en el create/update ostenten ese
  rol. Un cliente que llame a la mutación directamente puede enlazar cualquier cuenta al lote.
  Cerrarlo exige validación en el handler de backend, que está fuera del alcance frontend-only de
  este change.
- **Radio de impacto de la reconciliación del pivote**: `updatedByIdAggregateHook` reconcilia
  **solo** si `accountIds` llega como array (`Array.isArray`, línea 72-121). El formulario envía
  siempre el array —vacío incluido—, de modo que deseleccionar a todos los operarios borra los
  enlaces. Es el comportamiento buscado; conviene saberlo porque un futuro caller que omita la
  clave dejaría el pivote intacto en silencio.
