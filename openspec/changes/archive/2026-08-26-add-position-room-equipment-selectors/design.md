## Context

Ver `proposal.md` — Why para la motivación. Aquí solo el estado actual que condiciona el diseño.

**El diálogo y su cadena.** El detalle de la campaña
(`frontend/src/app/domains/admin/apps/production-planning/production-order-header/features/production-order-header-detail.component.ts:122-137`)
renderiza `au-production-order-position-list` en modo `embed` con
`parentFilter = { field: 'productionOrderHeaderId', value: parentId() }`. El diálogo de alta/edición
del lote vive en el listado
(`production-order-position/features/production-order-position-list.component.ts:141-228`), se abre
desde `onNew()` (365-369) y `onEdit()` (371-376), y hoy pasa al formulario embebido únicamente
`initial`, `mode` y `parentValue`. El centro de producción está disponible en el detalle de la
campaña (`shell.initial()`, líneas 153-163) pero **no se propaga**.

**Los dos campos ya existen, sin control que los pinte.** Los modelos de los dos formularios gemelos
(`production-order-position-form-embed.component.ts:110-129` y
`production-order-position-form.component.ts:109-130`) declaran `roomIds: string[]` y
`equipments: string | null`, los inicializan desde `initial` y los envían en el payload. Ningún
`hlm-field` los renderiza. Es lienzo en blanco: no hay nada que sustituir.

**El tipo del snapshot no existe en TypeScript.** `PositionEquipments` está documentado como prosa en
`blueprint/production-planning/production-order-position.aurora.yaml:82-108`. El tipo generado lo
declara `any` (`frontend/src/app/aurora.types.ts`, `equipments?: Maybe<Scalars['JSON']['output']>`) y
el modelo del formulario lo declara `string | null`, que es incorrecto para un `jsonb` de array.

**Lo que ya está disponible y no hay que construir.**

- `au-multiple-search-select` (`frontend/src/@aurora/components/multiple-search-select/`) declara
  `value` como `model<string[]>()`, satisface `FormValueControl<string[]>` y enlaza por
  `[formField]` (comentario del componente, líneas 68-71). Uso canónico en
  `iam/account/features/account-form.component.ts:273-278`: `[formField]` + `[options]="x() | toOptions: '{name}'"` +
  `[placeholder]="t('Select')"` + `[emptyMessage]="t('NoResults')"`.
- El fragmento de `equipment` (`equipment/data-access/equipment.graphql.ts:29-51`) ya devuelve `type`,
  `productionCenterId`, `roomId` y `processes { id rowId name isWeightRequired isEquipmentRequired }`
  — exactamente el shape que el snapshot pide para `equipmentProcesses`.

**Los formatos existen en el modelo pero no en la consulta.** `equipment.aurora.yaml:127-141` declara
la relación `equipmentFormats` (one-to-many hacia `ProductionPlanningEquipmentFormat`, clave
`equipmentId`), y `equipment-format.aurora.yaml` le da un `name` (`varchar 255`, no nullable) además
de `id` y `rowId`. El tipo generado la expone
(`aurora.types.ts:4778`, `equipmentFormats?: Maybe<Array<Maybe<ProductionPlanningEquipmentFormat>>>`),
pero el fragmento **no la selecciona** y una búsqueda de `equipmentFormats` en
`frontend/src/app/domains/admin/apps/production-planning/` no devuelve ninguna coincidencia: hoy el
frontend no lee formatos en ningún sitio. Sin ampliar el fragmento no hay formatos que ofrecer.
- El fragmento de `room` incluye `productionCenterId`.
- Las claves i18n `production-planning.production-order-position.RoomIds` ("Salas" / "Rooms") y
  `.Equipments` ("Equipos" / "Equipment") ya existen en
  `frontend/public/i18n/production-planning/{es,en}.json`.
- `useGraphqlGet(statement, key)` (`frontend/src/@aurora/composables/atoms/graphql/use-graphql-get.ts`)
  envuelve el fetcher en `runInInjectionContext`, así que su `get()` puede invocarse desde un
  manejador de evento (abrir el diálogo).

**Restricción del contrato del selector.** `au-multiple-search-select` declara su valor como
`model<string[]>()` y sus opciones como `Option[]` con `value: string`. La unidad de selección de este
change es la **combinación equipo + formato**, que no es un string por naturaleza: o se representa
como string, o no cabe en el componente. Esto condiciona D3 y D4 — no es una preferencia de estilo.

**Restricción del contrato de escritura.** `ProductionPlanningCreateProductionOrderPositionInput`
(`frontend/src/app/aurora.types.ts:4753-4763`) admite `roomIds`, `equipments`, `batch`, `startDate`,
`endDate`, `totalEstimatedWeight`, `productionOrderHeaderId` e `id`, y **nada más**. Una clave
huérfana en el payload es un error de GraphQL, no un campo ignorado.

## Goals / Non-Goals

**Goals:**

- Una sola fuente para el centro de producción que sirva a los dos modos del listado (embed y
  standalone) y un único punto de carga de opciones.
- Que la lógica no trivial (expansión equipo × formato, oferta en cascada, invalidación, composición
  del snapshot, inicialización en edición) viva en **funciones puras testeables**, no dentro de un
  `computed()` incrustado en la plantilla.
- Que la representación de la clave compuesta esté encapsulada: nadie construye ni parsea la clave a
  mano en un call site.
- Que el payload que sale del formulario siga cumpliendo el contrato del input generado.
- Que todo lo escrito sobre ficheros generados sea reconciliable (`.origin`) en el próximo regen.

**Non-Goals:**

- CRUD de formatos de equipo: los formatos se **leen** para ofrecerlos; se siguen creando y editando
  en el módulo `equipment-format`.
- Validación de que la combinación esté libre / no solapada con otro lote: no existe hoy y no se
  introduce.
- Completar el formulario standalone en modo alta (hoy no expone control para
  `productionOrderHeaderId`); solo se le da paridad en edición.
- Cualquier cambio en `packages/cli`, en el YAML o en backend.

## Decisions

> **Cambio de alcance (antes de implementar).** La versión previa de este diseño dejaba la selección
> de formato fuera de alcance y emitía `equipmentFormatId` / `equipmentFormatName` siempre a `null`.
> Esa decisión queda **derogada**: la unidad de selección es la combinación equipo × formato. Lo que
> se conserva intacto es el resto del andamiaje (D1, D2, D5, D6, D8); lo que se reescribe es la
> representación de la selección (D3), las funciones puras (D4), el efecto (D7) y los tests (D9), más
> una decisión nueva sobre el fragmento compartido (D10).

### D1 — Dos consultas por apertura de diálogo; la cascada se resuelve en memoria

Al abrir el diálogo se emite **una** consulta de salas y **una** de equipos, ambas filtradas en
servidor solo por el centro:

```ts
// salas
{ query: { where: { productionCenterId: { eq: centerId } }, order: buildSortOrder([]) } }
// equipos — el constraint es obligatorio para que `processes` Y `equipmentFormats` resuelvan
{ query: { where: { productionCenterId: { eq: centerId } }, order: buildSortOrder([]) },
  constraint: { relations: { processes: true, equipmentFormats: true } } }
```

El cliente parte los equipos por `type`, los expande por formato y calcula la oferta con un
`computed()` sobre las salas seleccionadas. **Alternativa descartada:** un `where` de cuatro niveles
(`or` de dos ramas con `roomId in [...]`) recalculado en cada cambio de selección. Se descarta porque
convierte cada clic en un round-trip para un catálogo que cabe entero en memoria (salas, equipos y
formatos de UN centro), y porque la oferta depende de un estado puramente local.

El constraint de relaciones no es decorativo: la selección GraphQL sola no hace eager-load en Aurora
(mismo patrón que `equipment/data-access/equipment.resolvers.ts:43,99`). Sin `processes`, el snapshot
saldría sin `equipmentProcesses` y **BR-PROD-POSITION-006** seguiría resolviendo `E = ∅` — el bug que
este change viene a cerrar, reintroducido desde el lado productor. Sin `equipmentFormats`, cada equipo
aparecería como una única opción sin formato y el requisito nuevo quedaría silenciosamente
incumplido: los dos son fallos que compilan y no lanzan, así que van cubiertos por la tarea de
verificación manual de la consulta.

### D2 — Las opciones se cargan en el listado (dueño del diálogo), no en el formulario ni en un resolver

El listado del lote es quien abre el diálogo, así que es quien carga. Dos composables
`useGraphqlGet` — uno para salas, uno para equipos — con las configs importadas **por el barrel del
módulo** (`from '../../room'`, `from '../../equipment'`), como ya hace
`equipment/data-access/equipment.resolvers.ts:22-24`. Eso honra **HR-BARRELS-001**: nunca deep-path a
`data-access/*.list-config`.

Los formularios siguen siendo tontos: reciben `[roomOptions]` y `[equipmentOptions]` como `input()`,
igual que `equipment-form` recibe `roomOptions` / `productionCenterOptions` / `processOptions`
(`equipment/features/equipment-form.component.ts:219-221`).

**Alternativas descartadas:**

- *Cargar en el resolver de ruta.* El diálogo vive dentro de la ruta del **detalle de la campaña**,
  cuyo resolver pertenece al módulo `production-order-header`. Meter ahí las opciones del lote acopla
  un módulo al otro y paga la consulta aunque el diálogo nunca se abra.
- *Usar el fetcher `queryGet` directamente en `onNew()`/`onEdit()`.* `queryGet` hace
  `inject(Apollo)`; invocado desde un manejador de evento está fuera de contexto de inyección. El
  composable ya envuelve la llamada en `runInInjectionContext` (skill `catalyst-data-layer`), así que
  es la capa correcta para un componente.

### D3 — Un campo auxiliar `equipmentSelectionKeys` con clave compuesta, y el submit lo traduce a `equipments`

Las salas enlazan directo: `[formField]="signalForm.roomIds"` sobre un campo real del esquema.

Los equipos **no pueden** enlazar contra `signalForm.equipments`: ese campo es el snapshot (array de
objetos), no una lista de valores de selector. Se añade al modelo un campo auxiliar
`equipmentSelectionKeys: string[]` que es el que enlaza el selector, y en `submit()` se compone
`equipments` a partir de él y **se elimina `equipmentSelectionKeys` del payload**.

**Representación de la clave: string `${equipmentId}:${equipmentFormatId ?? ''}`.** No es una
elección estética, la impone el componente: `au-multiple-search-select` es `FormValueControl<string[]>`
y sus `Option.value` son `string` (ver Context). Un objeto `{ equipmentId, equipmentFormatId }` no
cabe sin cambiar el componente de `@aurora`, que es Framework mode y otro alcance. El delimitador `:`
es seguro porque los dos lados son UUID y un UUID no contiene `:`; la ausencia de formato se codifica
como sufijo vacío, que es distinguible de cualquier UUID.

La clave se construye y se parsea **solo** en dos funciones puras (`encodeEquipmentSelectionKey` /
`decodeEquipmentSelectionKey`, D4). Ningún componente interpola ni hace `split(':')` a mano: si algún
día la representación cambia, cambia en un único sitio y sus tests lo respaldan.

El motivo de que sea un campo del modelo y no un `signal` local es el gating del diálogo: el botón
Guardar está deshabilitado con `!form.signalForm().dirty()`
(`production-order-position-list.component.ts:183-186` y `214-217`). Una escritura programática sobre
`model.equipments` no marca el formulario como sucio, así que el usuario vería su selección y no
podría guardarla. Enlazar por `[formField]` sobre un campo del modelo hace que la interacción marque
`dirty` sin trucos.

El borrado de `equipmentSelectionKeys` del payload es obligatorio, no higiénico: el input generado no
lo declara (ver Context) y una clave huérfana rompe la mutación. Es el mismo fallo que ya se vivió con
`code` en este mismo agregado.

### D4 — La lógica pura vive en `data-access/production-order-position.derive.ts`

Fichero nuevo, hand-written, sin imports de Angular, con su `*.derive.spec.ts` al lado. Es la
ubicación que prescribe la skill `catalyst-project-structure` para lógica derivada pura
(`data-access/[module].derive.ts`) y hay precedente vivo en el BC:
`production-planning/shared/dialogs/finish-event-flow.derive.ts` + `.derive.spec.ts`.

Exporta el tipo del snapshot y las funciones de la clave compuesta, la oferta y el snapshot:

| Export | Responsabilidad |
| --- | --- |
| `PositionEquipmentEntry` / `PositionEquipments` | El tipo real del `jsonb`, transcrito del YAML (líneas 82-108). Nada de `any`. |
| `encodeEquipmentSelectionKey({ equipmentId, equipmentFormatId })` | Única fuente de la clave compuesta (D3). |
| `decodeEquipmentSelectionKey(key)` | Devuelve `{ equipmentId, equipmentFormatId: string \| null }`. Único sitio con conocimiento del delimitador. |
| `assignableEquipmentOptions({ equipments, selectedRoomIds })` | Filtra (`STATIONARY` con `roomId ∈ selectedRoomIds` ∪ `MOBILE`, o `[]` si no hay salas) **y expande por formato**. Devuelve `{ value, label }[]`: `value` es la clave compuesta y `label` es `nombreEquipo (nombreFormato)`, o `nombreEquipo` si el equipo no tiene formatos. |
| `retainAssignableSelection({ selectedKeys, assignableKeys })` | Intersección de la selección con la oferta vigente, por clave compuesta. |
| `buildPositionEquipments({ selectedKeys, equipments, previous })` | Snapshot: una entrada por clave. Reutiliza los valores de la entrada de `previous` cuyo par (`equipmentId`, `equipmentFormatId`) coincide; compone una nueva si es un alta. En ambos casos **proyecta** al contrato del YAML, descartando claves ajenas (D11). |
| `initialEquipmentSelectionKeys(equipments)` | Mapea cada entrada del snapshot a su clave compuesta para hidratar el selector en edición. |

El tipo de retorno de `assignableEquipmentOptions` se declara localmente como
`{ value: string; label: string }[]`, estructuralmente asignable a `Option` de `@aurora/components`.
Se evita el import a propósito: el fichero se mantiene sin dependencias del framework, que es lo que
hace que su suite corra sin TestBed.

**La etiqueta se compone aquí, no en la plantilla.** `nombreEquipo (nombreFormato)` es concatenación
de dos datos, no texto de interfaz: no lleva i18n y sí lleva test. Dejarla en el template la volvería
no testeable y repetida en los dos formularios gemelos.

Los dos formularios importan de este fichero por **ruta relativa intra-módulo**
(`../data-access/production-order-position.derive`), no por el barrel. Es lo que permite
HR-BARRELS-001 (caso 6: lo interno del módulo va por ruta relativa) y evita tocar
`data-access/index.ts`, que es un fichero generado que el regen reescribiría perdiendo el export.

**Invalidación como un único invariante.** No hay una regla "quita los STATIONARY de la sala que
retiras", otra "conserva los MOBILE" y otra "quita todos los formatos de ese equipo": hay **una** —
`selección ⊆ oferta`, evaluada por clave compuesta. Retirar una sala saca de la oferta todas las
combinaciones de sus estacionarios (las de todos sus formatos, sin caso especial) y la intersección
las elimina; las de los móviles siguen en la oferta y sobreviven. Corolario deliberado: al retirar la
**última** sala la oferta es vacía y la selección queda vacía, móviles incluidos. Es lo correcto
porque con cero salas el selector no se renderiza y una selección invisible no debe persistirse.
Alternativa descartada: mantener los móviles con cero salas — dejaría al usuario guardando
combinaciones que no puede ver ni quitar.

### D5 — El centro de producción se resuelve en el listado, con dos fuentes y una sola salida

```
embed:      header-detail (shell.initial().productionCenterId)
                └─ [productionCenterId] ─▶ position-list ─┐
standalone: position-list (dialogInitial().productionOrderHeader.productionCenterId) ─┤
                                                                                      ▼
                                                    resolvedCenterId (computed) ─▶ fetch + [inputs] a los dos forms
```

- **Embed** (el camino real de uso): `production-order-header-detail.component.ts` pasa
  `[productionCenterId]="campaign()?.productionCenterId ?? null"` a `au-production-order-position-list`;
  el listado lo recibe como `input<string | null>(null)`.
- **Standalone**: el centro se deriva de la campaña del propio lote,
  `dialogInitial()?.productionOrderHeader?.productionCenterId`. Requiere dos cosas mínimas:
  1. añadir `productionCenterId` a la sub-selección `productionOrderHeader` del fragmento
     (`production-order-position.graphql.ts:36-49` — la sub-selección ya existe, solo falta ese
     campo);
  2. que `onEdit()` pase el constraint de relación al traer el lote:
     `shell.fetchForEdit(id, { constraint: { relations: { productionOrderHeader: true } } })` —
     `fetchForEdit` acepta variables (`use-aggregate-shell.ts:41`) y sin el constraint la relación
     vuelve `null`, igual que en D1.
- **Standalone en modo alta**: no hay lote del que derivar campaña, luego no hay centro y los dos
  selectores se omiten (requisito "Sin centro de producción conocido no se ofrecen asignaciones").
  No es una regresión: ese formulario tampoco expone hoy control para `productionOrderHeaderId`.

`resolvedCenterId` es un `computed()` con esas dos fuentes en cascada, y es el único disparador de la
carga de opciones. Alternativa descartada: cablear el centro como `input()` también en el formulario
standalone desde su ruta — obligaría a tocar los resolvers del módulo y no resuelve el caso de
edición fila a fila, donde la campaña depende del registro elegido.

### D6 — Todo lo escrito sobre generados va en `#region AI customizations` y es reconciliable

Los seis ficheros generados que se tocan tienen entrada en los locks del BC
(`blueprint/production-planning/.locks/front/production-order-position.lock.json`,
`production-order-header.lock.json` y `equipment.lock.json`), verificado fichero a fichero. Los locks
son por módulo y no se consultan entre sí, así que la comprobación hay que hacerla en el lock del
módulo dueño de cada fichero — de ahí que el fragmento de equipment se verifique en su propio lock y
no en el del lote. Eso significa que un
`catalyst generate --force` posterior compara contra el `.origin` y deja el conflicto a la vista en
vez de pisar en silencio — **HR-CODEGEN-001** COMPLY: el generado se edita en sitio y `.origin`
reconcilia; no se crea ningún componente paralelo (eso sería el shadow-module antipattern de
HR-MODULES-001).

Se marca con `#region AI customizations` / `#endregion` cada bloque nuevo, siguiendo el precedente
literal de `equipment/features/equipment-form.component.ts:256-278` (ahí viven el `computed()` de
salas filtradas y el `effect()` + `untracked()` de invalidación que este change replica para dos
niveles).

Se sabe de antemano que **habrá** un hunk de conflicto en el próximo regen: el tipo de `equipments`
en el modelo pasa de `string | null` (lo que emite la plantilla) a `PositionEquipments | null`. Es un
conflicto esperado y correcto de reconciliar a mano; el arreglo de raíz sería en la plantilla del CLI,
que es Framework mode y está fuera de alcance (**HR-MODES-001** COMPLY).

### D7 — El `effect()` de invalidación replica el patrón probado, pero la lógica no vive dentro

```ts
effect(() => {
  const assignableKeys = this.assignableEquipmentKeys(); // computed sobre las opciones
  untracked(() => {
    const kept = retainAssignableSelection({
      selectedKeys: this.model().equipmentSelectionKeys,
      assignableKeys,
    });
    if (kept.length !== this.model().equipmentSelectionKeys.length) {
      this.model.update((value) => ({ ...value, equipmentSelectionKeys: kept }));
    }
  });
});
```

`untracked()` es lo que evita que la escritura del propio modelo re-dispare el efecto (el patrón de
`equipment-form.component.ts:266-276`), y la guarda de longitud evita escrituras no-op. La decisión
de diseño es que **el efecto no contiene reglas**: delega en la función pura, que es la que se
testea. Un efecto es un cable, no un sitio donde razonar.

### D8 — i18n: se reutilizan las claves existentes

`t('production-planning.production-order-position.RoomIds')` y `.Equipments` para las etiquetas;
`t('Select')` como placeholder y `t('NoResults')` como `emptyMessage`, ambos ya presentes en el
diccionario global (`frontend/public/i18n/es.json`). No se añade ninguna clave, así que no hay riesgo
de `missingKey` ni de desincronizar es/en.

### D9 — Estrategia de test y runner

Runner: **`pnpm --filter aurora-front test`** (paquete `aurora-front`, script `ng test`, builder
`@angular/build:unit-test` con `runner: vitest` por defecto). Para acotar a un fichero se usa
`--include`, que es un array de globs **relativos a la raíz del proyecto** (`frontend/`):

```bash
pnpm --filter aurora-front test -- --include "src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.spec.ts"
```

Verificado contra `ng test --help` en este worktree: existen `--include`, `--filter` (regex sobre
nombres de test) y `--isolate` (por defecto `false`). No canalizar la salida a `head`/`tail`: el pipe
enmascara el exit code y un fallo se lee como verde.

Dos niveles de test, con TDD (rojo primero) en ambos:

1. **Funciones puras** — `production-order-position.derive.spec.ts`, sin Angular ni TestBed, al
   estilo de `shared/dialogs/finish-event-flow.derive.spec.ts`. Cubre las funciones de D4: ida y
   vuelta de la clave compuesta (con y sin formato), oferta STATIONARY ∪ MOBILE expandida por
   formato, equipo sin formatos como una sola opción sin sufijo, oferta vacía sin salas, intersección
   de la selección por clave, snapshot con dos entradas para el mismo equipo con formatos distintos,
   `equipmentFormat*` en `null` para el equipo sin formatos, preservación de la entrada previa por el
   par (equipo, formato), e hidratación de claves desde el snapshot.
2. **Modelo del formulario** — `production-order-position-form-embed.component.spec.ts` con TestBed
   y `setInput`, **sin `detectChanges()`**, exactamente como el piloto de Signal Forms
   `o-auth/scope/features/scope-form.component.spec.ts:1-45`: así no se dispara el cargador lazy de
   transloco y se ejercita solo el modelo. Cubre la inicialización en edición (incluido un snapshot
   con dos entradas del mismo equipo) y, sobre todo, que el payload emitido por `save` lleve
   `equipments` compuesto y **no** lleve `equipmentSelectionKeys`.

Como el builder corre vitest con `--isolate: false`, se evita `vi.mock` a nivel de módulo (es
inestable sin aislamiento); si hiciera falta doblar algo, `vi.spyOn` sobre la instancia y
`mockRestore`. En la práctica no debería hacer falta: la lógica que importa es pura.

Lo que **no** se testea con suite automatizada, por no tener precedente en el BC y por coste/valor:
el renderizado condicional del selector de equipos y el gating del botón Guardar. Se cubren con la
puerta de verificación (`/code-review`, un pase — tier Medium) y un smoke manual del diálogo.

### D10 — Se amplía el fragmento compartido de equipment, no se escribe un documento paralelo

`equipmentFormats { id rowId name }` entra en `productionPlanningEquipmentFields`
(`equipment/data-access/equipment.graphql.ts:29-51`), el fragmento que comparten el listado, el
detalle y los resolvers de equipment. El fichero está cubierto por
`blueprint/production-planning/.locks/front/equipment.lock.json` (verificado), así que el regen deja
`.origin` y no pisa.

Se piden solo tres campos: `id` (para la clave compuesta), `name` (para la etiqueta) y `rowId` (por
coherencia con cómo el fragmento selecciona el resto de relaciones). Nada más: el snapshot no guarda
más que id y nombre del formato.

**Alternativa descartada:** un documento GraphQL propio del módulo del lote
(`data-access/*.fetcher.ts` con su selección a medida), que existe como patrón en el repo
(`planner/data-access/planner.graphql.ts`). Se descarta porque duplicaría la selección del mismo
agregado en dos sitios que envejecerían por separado, justo el drift que el fragmento único evita. El
coste de ampliar el compartido está acotado: el campo vuelve `null` mientras no se pida el constraint,
de modo que ninguna pantalla existente cambia de comportamiento.

### D11 — Toda entrada del snapshot se proyecta al contrato, también las preservadas

Una fila real de `equipments` traída de la base de datos por el usuario contiene
`"__typename": "ProductionPlanningProcess"` dentro de `equipmentProcesses`: el escritor legacy copió
el objeto crudo de Apollo sin limpiarlo. El `jsonb` no valida nada, así que el ruido se persistió y
sigue ahí.

Decisión: `buildPositionEquipments` **proyecta** cada entrada — sin excepción, incluidas las que se
preservan en modo edición — a exactamente los campos del contrato documentado en el YAML:
`equipmentId`, `equipmentName`, `equipmentFormatId`, `equipmentFormatName` y
`equipmentProcesses[{ id, name, rowId, isWeightRequired, isEquipmentRequired }]`. Cualquier clave
ajena (`__typename` y lo que venga) se descarta por construcción, porque la proyección es explícita
campo a campo y no un spread del objeto de origen.

**Esto no contradice D8 ni el requisito de refresco en reasignación.** Se normalizan las **claves**,
no se refrescan los **valores**: los procesos de una entrada preservada se copian tal cual del
snapshot anterior, no se releen del equipo. La distinción importa porque es lo que mantiene vivo el
trade-off de **BR-PROD-POSITION-006**: una entrada que no se reasigna sigue mostrando la foto vieja de
sus procesos, solo que sin basura alrededor.

El efecto secundario es el que interesa: el productor nuevo escribe siempre el shape canónico, y cada
edición de un lote antiguo sanea su fila al guardar. No hay migración de datos, ni hace falta — es
saneado gradual y sin riesgo.

**Alternativa descartada:** un `delete entry.__typename` (o un `omit` genérico de claves que empiezan
por `__`) sobre el objeto de origen. Se descarta porque persigue síntomas: solo elimina las claves que
alguien recordó nombrar, y deja pasar cualquier otra que un futuro escritor añada. La proyección
explícita es una lista blanca, y una lista blanca no se queda corta por olvido.

### D12 — Post-implementation fixes from the fresh-context `/code-review` (tarea 8.1): shared composable, load-gated invalidation, dialog-options gating

Cuatro hallazgos CONFIRMADOS por el `/code-review` en contexto fresco sobre el diff de este change,
todos corregidos con TDD:

**1. Carrera de pérdida de datos (la más grave).** El `effect()` de invalidación (D7) se ejecutaba
con `equipmentOptions()` todavía vacío — la consulta de `useGraphqlGet` (D2) es asíncrona y el
diálogo no tiene gate de carga. Esa primera ejecución calculaba una oferta vacía y **vaciaba**
`equipmentSelectionKeys` del modelo antes de que la consulta resolviera; cuando el catálogo real
llegaba, la intersección operaba sobre una selección ya vacía y no había forma de recuperarla —
guardar borraba en silencio las asignaciones de equipo del lote. Reproducido con un test que
hidrata el modelo desde `initial` con una selección, deja `equipmentOptions` en su valor por
defecto (`[]`), fuerza el efecto con `TestBed.tick()` y comprueba que la selección sobrevive —
falla contra el código previo a esta decisión. **Arreglo:** el efecto se guarda con
`equipmentOptions().length > 0` (el input CRUDO, no la oferta derivada) antes de invalidar nada —
el mismo precedente ya usado en `equipment/features/equipment-form.component.ts:266` (guarda sobre
`roomOptions().length`). Con el centro nunca resuelto (variante permanente del bug: sin centro
conocido no se dispara ninguna consulta, D5) el guard nunca se abre y el modelo no se toca, que es
el comportamiento correcto del requisito "sin centro conocido no se ofrecen asignaciones".

**2. Oferta obsoleta con centro nulo.** `loadDialogOptions()` retornaba en `centerId == null` sin
tocar los dos `useGraphqlGet`; sus `items()` conservaban el catálogo del centro anterior y el único
gate del formulario (`roomOptions().length > 0`) no lo detectaba. **Arreglo:** función pura nueva
`dialogOptionsFor({ centerId, items })` — `items` solo si `centerId` es conocido, `[]` en caso
contrario — consumida por dos `computed()` en el listado (`roomOptionsForDialog`,
`equipmentOptionsForDialog`) que sustituyen a `roomOptionsFetch.items()` /
`equipmentOptionsFetch.items()` en los `[roomOptions]` / `[equipmentOptions]` de ambos formularios.
No se muta el estado interno del composable `useGraphqlGet` (haría falta tocar `@aurora/`, fuera de
alcance de Solution mode): se filtra en el punto de consumo, que es donde vive el dato de si el
centro es conocido.

**3. ~50 líneas duplicadas entre los formularios gemelos.** El mapeo a `AssignableEquipment[]`, el
`computed()` de oferta, el `effect()` de invalidación (con el arreglo del punto 1) y el bloque de
composición del snapshot en `submit()` eran idénticos byte a byte en los dos formularios.
**Arreglo:** extraídos a `data-access/use-equipment-selection.ts`, un composable Angular nuevo
(`computed`/`effect`, por eso vive en un fichero **sibling** a `production-order-position.derive.ts`
y no dentro de él — D4 exige que ese fichero se mantenga sin imports de Angular) que expone
`assignableEquipmentOptionsList` y `buildEquipmentsSnapshot`. Ambos formularios lo consumen por
ruta relativa (`../data-access/use-equipment-selection`), igual que ya hacían con
`production-order-position.derive` (D4) — nunca por el barrel del módulo, mismo motivo
(HR-BARRELS-001 caso 6). El arreglo del punto 1 vive **una sola vez** dentro de este composable.

**4. Refetch en cada apertura del diálogo.** `onNew()`/`onEdit()` volvían a disparar las dos
consultas aunque el centro no hubiera cambiado desde la última carga (Apollo es no-cache global en
este proyecto). **Arreglo:** función pura nueva `shouldLoadDialogOptions({ centerId,
lastLoadedCenterId })` — `true` solo si el centro es conocido y distinto del último cargado con
éxito — y una señal `lastLoadedDialogOptionsCenterId` en el listado que `loadDialogOptions()`
actualiza tras disparar la consulta. Se resetea a `null` en el propio `return` anticipado del punto
2: una vez el centro deja de ser conocido no hay garantía de que lo último cargado siga vigente, así
que la siguiente apertura con un centro resoluble —aunque sea el mismo de antes— vuelve a
consultar.

Las dos funciones nuevas del punto 2 y 4 se añaden a `production-order-position.derive.ts` (D4):
son puras, sin Angular, y su suite (`production-order-position.derive.spec.ts`) las cubre sin
TestBed.

### D13 — Columna `equipments` del listado: texto legible en vez del array crudo

La celda generada de la columna `equipments` (`production-order-position.columns.ts`) usaba el
cell genérico `${info.getValue<string>() ?? ''}` — pensado para escalares — sobre un array de
objetos: JavaScript lo serializa como `"[object Object],[object Object]"`. **Arreglo:** función
pura nueva `formatPositionEquipmentsLabel(equipments)` en `production-order-position.derive.ts`
(mismo `equipo (formato)` que ya usa `assignableEquipmentOptions` para las opciones del selector —
D4 — pero aplicada al snapshot persistido, no a la oferta), consumida por la celda dentro de
`#region AI customizations`. La columna `roomIds` tiene el mismo cell genérico y hoy muestra los
UUID crudos de las salas separadas por coma — no `[object Object]`, porque es un array de
strings, no de objetos — pero tampoco es un nombre legible: el fragmento GraphQL del lote no trae
la relación `rooms`, solo el FK escalar `roomIds`, así que no hay nombre que pintar sin ampliar la
consulta. Queda fuera de alcance de este arreglo — no se toca.

## Risks / Trade-offs

- **El snapshot envejece.** Si un admin cambia los procesos de un equipo después de asignarlo, el
  lote sigue con la foto vieja → *Mitigación*: es el trade-off ya documentado y aceptado en
  **BR-PROD-POSITION-006**; se reproduce aquí conscientemente y se declara como regla nueva (refresco
  solo en reasignación) para que quede en el catálogo, no en la memoria de nadie.
- **`equipmentSelectionKeys` filtrándose al payload.** Un futuro editor que añada un campo al modelo
  y copie el spread del submit puede reintroducir la clave huérfana → *Mitigación*: el test del
  payload (D9, nivel 2) falla en ese caso; es exactamente el test que hay que escribir primero.
- **La clave compuesta parseada a mano.** Si alguien interpola `${id}:${fmt}` o hace `split(':')` en
  un componente, el día que cambie la representación se rompe en silencio → *Mitigación*: encode y
  decode son las dos únicas puertas (D3) y tienen test de ida y vuelta; el `/code-review` de la
  puerta 8.1 debe rechazar cualquier manipulación de la clave fuera del fichero `derive`.
- **Relación sin constraint = fallo silencioso.** Olvidar `equipmentFormats` (o `processes`) en el
  constraint compila, no lanza y degrada el comportamiento sin avisar → *Mitigación*: verificación
  manual explícita de la consulta antes de cablear la UI (tarea 2.2), más el smoke de extremo a
  extremo que comprueba el snapshot persistido.
- **Ampliar el fragmento compartido toca a todos los consumidores de equipment** (listado, detalle,
  resolvers) → *Mitigación*: se añade solo una relación de tres campos, inerte sin el constraint
  (D10); la suite completa del frontend y el build entran en las tareas de verificación.
- **Regen sobre los seis ficheros.** El conflicto del tipo de `equipments` es seguro, y hay más
  superficie de conflicto en las plantillas de los dos formularios y ahora también en el fragmento de
  equipment → *Mitigación*: cobertura de lock verificada en los tres locks (D6, D10) y regiones
  `#region AI customizations` que hacen el hunk legible; la reconciliación se hace trozo a trozo,
  nunca con un accept masivo sobre el directorio.
- **Doble fuente para el centro.** Dos caminos (input vs relación del lote) para un mismo dato es
  superficie de bug → *Mitigación*: se colapsan en un único `computed()` (`resolvedCenterId`) que es
  el único consumidor; nadie más lee las fuentes por separado.
- **Catálogos grandes, ahora multiplicados.** `au-multiple-search-select` precarga todas las opciones
  (rango sano 20–500 según su story) y la expansión por formato multiplica el número de opciones por
  los formatos de cada equipo → *Mitigación*: el filtro por centro acota fuerte y las opciones se
  expanden solo para las salas seleccionadas, no para el centro entero. Si un centro llegara a
  cientos de combinaciones, la salida documentada es `au-async-multiple-search-select`, que es un
  cambio local del template.
- **Formatos con nombres iguales en el mismo equipo.** Dos formatos homónimos producen dos opciones
  con la misma etiqueta y distinta clave → *Mitigación*: no se corrige aquí (el nombre del formato es
  dato del usuario y `equipment-format` no impone unicidad); las dos opciones son seleccionables por
  separado y el snapshot las distingue por `equipmentFormatId`, así que no hay ambigüedad en el dato,
  solo en la etiqueta.
- **Un lote con salas de otro centro (dato histórico).** Si `roomIds` contiene una sala que ya no
  pertenece al centro, no estará en las opciones y el chip no se pinta → *Mitigación*: no se corrige
  aquí (no hay caso reportado, y limpiar datos históricos desde un formulario sería peor); el
  selector no borra por su cuenta lo que no reconoce en `roomIds`.

## Migration Plan

No hay migración de datos: `roomIds` y `equipments` son campos existentes y nullable, y los lotes ya
creados quedan con su valor actual. Nada que desplegar fuera del bundle de frontend. Rollback =
revertir el commit del frontend; el backend no cambia y sigue leyendo `equipments` como hasta ahora
(con `E = ∅` para los lotes sin asignar, que es el comportamiento previo).
