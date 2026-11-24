## Context

Ver `proposal.md` — Why para la motivación y `specs/production-position-resource-assignment/spec.md`
para los requisitos. Aquí solo el estado actual que condiciona el diseño.

**El diálogo y su dueño.** El diálogo de alta/edición del lote vive en el listado
(`production-order-position-list.component.ts:158-248`), se abre desde `onNew()` (líneas 454-461) y
`onEdit()` (463-475), y ya pasa a los dos formularios gemelos `initial`, `mode`, `parentValue`,
`[roomOptions]` y `[equipmentOptions]` (líneas 180-189 y 214-222). El patrón de "el listado carga,
el formulario es tonto" ya está establecido por el change anterior (`design.md` D2 de
`2026-08-26-add-position-room-equipment-selectors`) y este change lo reutiliza sin inventar nada.

**El payload va en pass-through.** `useAggregateShell.save(value, mode)`
(`frontend/src/@aurora/composables/presets/use-aggregate-shell.ts:57-88`) hace
`value as unknown as Record<string, unknown>` y lo entrega íntegro a `detail.create` /
`detail.update`. No hay proyección ni lista blanca en medio: **lo que el formulario pone en el
modelo llega al input de GraphQL**. Corolario en los dos sentidos: `accountIds` viaja gratis porque
el input lo declara, y una clave huérfana rompe la mutación (el fallo ya vivido con `code` en este
mismo agregado).

**La consulta del catálogo no existe hoy en este módulo.** El comentario de
`production-order-position.graphql.ts:210-217` documenta que la consulta generada
`getOperatorAccountsProductionOrderPositionQuery` fue **eliminada** por el change
`static-graphql-documents`: tenía forma ficticia (argumentos que el schema no admite) y ningún
consumidor. El único documento vivo para ese campo es hand-written y pertenece al módulo `planner`
(`planner/data-access/planner.graphql.ts:50-60`, operación
`ProductionPlanningGetOperatorAccountsForPlanner`). La forma real del campo, leída del schema
generado, **no admite argumentos**:

```
productionPlanningGetOperatorAccountsProductionOrderPosition: [ProductionPlanningOperatorAccount]!
```

(`frontend/src/app/aurora.types.ts:5476`). El DTO devuelto expone `id`, `username`, `email`, `name`
y `surname` (`aurora.types.ts:4854-4861`), con `username` no nullable y los otros tres nullable, y
los **elementos del array son nullable** (`Array<Maybe<…>>`): hay que filtrar nulos al mapear.

> **Consecuencia directa sobre el diseño.** Como la consulta no existe, el módulo del lote la
> **declara** en vez de **consumirla**: documento hand-written, sin argumentos, en su propio
> `graphql.ts`. La intención se mantiene intacta — **el módulo del lote es dueño de su documento y
> NO importa el del `planner`** — y el precio es concreto y acotado: hay que regenerar tipos
> (`pnpm --filter aurora-front graphql:types`) y elegir un nombre de operación único, porque
> `ProductionPlanningGetOperatorAccountsForPlanner` ya está tomado. Ese es el contenido de D1.

**La relación ya viaja en el fragmento.** `production-order-position.graphql.ts:64-78` selecciona
`accounts { id rowId type code email username … }`. Hay `id`, que es lo único que la
inicialización en edición necesita. **No hay cambio de fragmento en este change.** Nótese que esa
sub-selección **no** trae `name` ni `surname` (son del usuario IAM, no de la cuenta): las etiquetas
salen siempre del catálogo, nunca de `initial.accounts`.

**El pivote lo reconcilia el backend.** `updatedByIdAggregateHook`
(`production-planning-drizzle-production-order-position.repository.ts:72-121`) calcula `idsToAdd` /
`idsToRemove` y sólo actúa `if (Array.isArray(aggregate?.accountIds))`. El formulario envía siempre
el array —vacío incluido—, así que "deseleccionar a todos" borra los enlaces. El frontend no
compone, no diffea y no ordena nada del pivote.

**Restricción del componente de selección.** `au-multiple-search-select`
(`frontend/src/@aurora/components/multiple-search-select/multiple-search-select.component.ts`)
declara `value` como `model<string[]>()` y `options` como `Option[]` con `value: string`, y satisface
`FormValueControl<string[]>`, así que enlaza por `[formField]`. Dos detalles verificados en el
fuente que condicionan el diseño:

- `selectedOptions` (líneas 80-83) es `options().filter(o => ids.includes(o.value))`: un id que no
  está en la oferta **no pinta chip**, aunque siga en el modelo;
- `onValueChange` (líneas 89-91) hace `value.set(options.map(o => o.value))`: **cualquier
  interacción con el selector reescribe el modelo con sólo lo que la oferta reconoce**, de modo que
  un id no ofertado se pierde al primer clic. Esto es trade-off, no bug (ver Risks).

**Lo que ya existe y no hay que construir.**

- La clave i18n `production-planning.production-order-position.Accounts` en los dos idiomas —
  "Operarios" / "Operators" (`frontend/public/i18n/production-planning/{es,en}.json:155`).
- `useGraphqlGet(document, key)`
  (`frontend/src/@aurora/composables/atoms/graphql/use-graphql-get.ts:12-34`), que envuelve el
  fetcher en `runInInjectionContext` y por eso puede invocarse desde un manejador de evento (abrir
  el diálogo). Su `get(variables?)` acepta no recibir variables, que es justo lo que una consulta
  sin argumentos necesita.
- `production-order-position.derive.ts`, fichero hand-written **ya existente** con lógica pura sin
  imports de Angular, y su suite `production-order-position.derive.spec.ts`.

**Estado del working tree (no revertir).** Los dos formularios gemelos tienen cambios sin commitear,
aprobados por el usuario y ajenos a este change: el grupo de input con el sufijo `Kg` sobre
`totalEstimatedWeight` (`hlm-input-group` + `auKilogramsInput` + `step="0.001"`) y la
redistribución del grid (`md:col-span-5`/`4` → `md:col-span-3`). Viajarán en el mismo commit. Al
implementar, **no** deshacerlos ni "restaurar" el fichero.

## Goals / Non-Goals

**Goals:**

- Que el selector sea el camino más corto que ya permite la arquitectura: un campo del modelo, un
  `hlm-field`, y cero lógica de persistencia en el frontend.
- Que la lógica no trivial (composición de la etiqueta, hidratación en edición) viva en **funciones
  puras testeables** del `derive`, no dentro de un `computed()` de plantilla ni duplicada en los dos
  gemelos.
- Que el catálogo se pida **una vez** y no una por apertura de diálogo.
- Que la personalización sea reconciliable (`.origin`) en el próximo regen.

**Non-Goals:**

- Validar en el backend que los `accountIds` recibidos ostenten el rol (límite declarado en
  `proposal.md`; exige tocar el handler, y este change es frontend-only).
- CRUD de operarios o de roles: se **leen** para ofrecerlos; se gestionan en `iam`.
- Mostrar los operarios asignados en la **columna** del listado de lotes. Esta capacidad se limita
  al diálogo; el fragmento ya trae `accounts`, así que es un añadido barato y separable, pero no
  está en los requisitos de este change.
- Cualquier cambio en `packages/cli`, en el YAML o en backend.

## Decisions

### D1 — El documento GraphQL se declara en el módulo del lote, hand-written y sin argumentos

Se añade a `production-order-position.graphql.ts`, dentro de `#region AI customizations`, un
documento estático con la forma real del schema (sin argumentos) y la selección mínima que la
etiqueta necesita:

```ts
query ProductionPlanningGetOperatorAccountsForProductionOrderPosition {
  productionPlanningGetOperatorAccountsProductionOrderPosition {
    id
    username
    email
    name
    surname
  }
}
```

El nombre de la operación **debe ser único en todo el frontend** (el codegen agrega todos los
documentos de `src/**/*.{graphql,widgets}.ts` en un solo esquema de tipos, `frontend/codegen.ts`), y
`ProductionPlanningGetOperatorAccountsForPlanner` ya está tomado; el sufijo
`ForProductionOrderPosition` lo distingue. `email` entra porque el DTO lo expone y es el
identificador humano de reserva si un día la etiqueta cambia; no se usa hoy.

Además se **actualiza el comentario de las líneas 210-217** para que deje de decir que el campo no
tiene consumidor en este módulo: ahora lo tiene, con documento propio y con la forma correcta. Un
comentario que describe un estado que ya no existe es peor que no tener comentario.

**Alternativa descartada: importar `getOperatorAccountsQuery` del módulo `planner`.** Es lo que el
comentario actual sugiere como "ya cubierto", y se descarta por dos motivos independientes. Primero,
acopla el módulo del lote a un módulo hermano por su superficie interna: el `planner` es un módulo
hand-written con su propio DTO (`planner.types.ts:1-10`) y sus propios criterios de selección, y
mañana puede recortar campos que el diálogo necesita. Segundo, el usuario lo excluyó
explícitamente. Duplicar 8 líneas de documento GraphQL es más barato que un acoplamiento entre
módulos que nadie recordará.

**Alternativa descartada: regenerar el módulo con `catalyst generate` para recuperar la consulta.**
Reintroduciría la forma ficticia que el change `static-graphql-documents` eliminó a propósito, y un
regen del módulo pisa ficheros de todo el BC. Fuera de alcance (Solution mode, HR-MODES-001).

### D2 — El catálogo se carga en el listado, perezoso y memoizado con un flag booleano

El listado es quien abre el diálogo, así que es quien carga — mismo reparto que salas y equipos
(D2 del change anterior). Un `useGraphqlGet<ProductionPlanningOperatorAccount>` más, con la clave
`'productionPlanningGetOperatorAccountsProductionOrderPosition'`, invocado desde `onNew()` y
`onEdit()`.

La memoización es un **booleano**, no una clave por centro:

```ts
private readonly operatorAccountsLoaded = signal(false);

private loadOperatorAccounts(): void {
  if (this.operatorAccountsLoaded()) return;
  this.operatorAccountsLoaded.set(true);
  this.operatorAccountsFetch.get().subscribe({
    error: () => this.operatorAccountsLoaded.set(false),
  });
}
```

El motivo es que **el catálogo de operarios es global**: no lo parametriza el centro de producción,
al contrario que salas y equipos, cuya oferta sí depende del centro y por eso necesitan
`shouldLoadDialogOptions({ centerId, lastLoadedCenterId })`. Reutilizar ese mecanismo aquí sería
introducir un parámetro que no existe. El flag se pone **antes** de suscribirse a propósito: dos
aperturas rápidas no deben lanzar dos consultas.

El flag se **resetea en error** (revisión de código posterior a este diseño): sin el reset, una
única consulta fallida dejaba el catálogo en blanco de forma permanente — el flag ya estaba en
`true` y ninguna reapertura del diálogo volvía a intentarlo. Con el reset, una siguiente apertura
del diálogo reintenta la consulta.

Consecuencia aceptada: si alguien cambia el rol configurado o los roles de una cuenta **mientras la
pantalla está abierta**, el catálogo memoizado se queda viejo hasta la siguiente navegación. Es el
mismo grado de frescura que ya tienen salas y equipos entre aperturas del mismo centro, y el
catálogo de operarios cambia con frecuencia de "casi nunca".

**Alternativa descartada: cargar en el resolver de la ruta.** El diálogo vive dentro de la ruta del
detalle de la campaña, cuyo resolver pertenece a `production-order-header`; meter ahí las opciones
del lote acopla un módulo al otro y paga la consulta aunque el diálogo nunca se abra. Mismo
razonamiento que en el change anterior.

**Alternativa descartada: usar el fetcher `queryGet` directo en `onNew()`/`onEdit()`.** `queryGet`
hace `inject(Apollo)` y desde un manejador de evento está fuera de contexto de inyección; el
composable ya envuelve la llamada (skill `catalyst-data-layer`).

### D3 — `accountIds` es un campo del contrato: entra en el modelo y NO se elimina del payload

Se añade `accountIds: string[]` al modelo de los dos formularios y se enlaza el selector con
`[formField]="signalForm.accountIds"`. Al hacer submit, `accountIds` **se queda** en el payload.

Este es el punto donde hay que resistir la tentación de copiar el patrón de equipos.
`equipmentSelectionKeys` **se elimina** del payload porque es una clave auxiliar que el input de
GraphQL no declara (una clave huérfana rompe la mutación). `accountIds` es lo contrario: está
declarado en el input de creación (`aurora.types.ts:4753-4763`) y en el de actualización
(`5214-5224`), y el backend lo consume en los hooks del repositorio. Quitarlo sería romper la
funcionalidad.

Que sea un campo del **modelo** (y no un `signal` local del componente) es además obligatorio por
el gating del diálogo: el botón Guardar está deshabilitado con `!form.signalForm().dirty()`
(`production-order-position-list.component.ts:202` y `235`). Una escritura programática
sobre un signal externo no marca el formulario como sucio; enlazar por `[formField]` sobre un campo
del modelo sí, sin trucos.

El modelo se hidrata en el `linkedSignal` existente:
`accountIds: initialAccountIds(init?.accounts)`.

### D4 — Dos funciones puras nuevas en `production-order-position.derive.ts`

El fichero ya existe, ya es hand-written, ya está sin imports de Angular y ya tiene suite. Se le
añaden dos funciones — no un fichero nuevo, no un composable: no hay estado reactivo que compartir
(ver D5), así que un composable como `use-equipment-selection.ts` no tendría nada que envolver.

| Export | Responsabilidad |
| --- | --- |
| `operatorAccountOptions(accounts)` | Mapea el catálogo a `{ value, label }[]`: `value` es el `id`, `label` es la etiqueta compuesta. Descarta los elementos nulos del array (el schema los declara `Maybe`). |
| `initialAccountIds(accounts)` | Extrae los `id` de `initial.accounts` para hidratar el modelo en edición. Descarta nulos. |

**La etiqueta se compone aquí, no en la plantilla.** Regla: `name surname (username)`, con los
tramos ausentes colapsados y sin dobles espacios; una cuenta sin `name` ni `surname` queda como
`(username)`, que sigue siendo seleccionable e identificable — nunca una etiqueta vacía. Es
**concatenación de datos, no texto de interfaz**: no lleva i18n y sí lleva test, exactamente el
mismo criterio que la etiqueta `equipo (formato)` del change anterior. Dejarla en el template la
volvería no testeable y estaría repetida byte a byte en los dos gemelos.

Los formularios importan estas funciones por **ruta relativa intra-módulo**
(`../data-access/production-order-position.derive`), como ya hacen con `initialEquipmentSelectionKeys`
— nunca por `data-access/index.ts`, que es generado y el regen reescribiría perdiendo el export.
Es el caso 6 de **HR-BARRELS-001** (lo interno del módulo va por ruta relativa) y el patrón ya
vivo en estos mismos ficheros.

`operatorAccountOptions` declara su retorno localmente como `{ value: string; label: string }[]`,
estructuralmente asignable a `Option` de `@aurora/components`. El import se evita a propósito: es
lo que mantiene el fichero sin dependencias del framework y su suite sin TestBed.

### D5 — NO hay efecto de invalidación para operarios, y es deliberado

El selector de equipos tiene un `effect()` + `untracked()` que intersecta la selección con la oferta
vigente, porque su oferta **cambia en caliente** al añadir o retirar salas (cascada sala →
combinación). El catálogo de operarios **no tiene cascada**: es global y no depende de ningún otro
campo del formulario. No hay nada que invalidar.

Copiar el efecto "por simetría" no sería neutro, sería un bug: es exactamente el hallazgo 1 del
`/code-review` del change anterior (`design.md` D12). El efecto se ejecutaría con el catálogo
todavía vacío —la consulta es asíncrona—, calcularía una intersección vacía y **borraría los
operarios ya asignados** del modelo antes de que llegara el catálogo; guardar entonces desasignaría
en silencio. Sin efecto, el modelo conserva lo que hidrató de `initial.accounts` hasta que el
usuario toque el selector, que es el comportamiento correcto.

Corolario que la implementación debe respetar: **nada poda `accountIds` contra la oferta**. Si un id
asignado no está en el catálogo, no pinta chip pero sigue en el modelo (ver Risks).

### D6 — Puerta de catálogo vacío en la plantilla, con la oferta como fuente

```html
@if (operatorOptions().length > 0) { … }
```

donde `operatorOptions` es el `computed()` que envuelve `operatorAccountOptions(operatorAccounts())`.
Se gatea sobre la **oferta ya mapeada** y no sobre un flag de carga porque los dos estados que hay
que ocultar son el mismo para el usuario: "todavía no ha llegado" y "no hay operarios configurados".
El requisito no distingue: sin catálogo, no hay selector y no hay error.

Es el mismo patrón literal de la puerta de salas (`roomOptions().length > 0`,
`production-order-position-form-embed.component.ts:130`), que a su vez copia la guarda de
`equipment/features/equipment-form.component.ts:270`.

**Ubicación en el grid**: el `hlm-field` de operarios va con `md:col-span-3`, después del de
equipos (`md:col-span-6`) y del de salas (`md:col-span-3`), completando la segunda fila de 12
columnas. El resto de la rejilla no se toca.

### D7 — Todo lo escrito sobre generados va en `#region AI customizations` y es reconciliable

Los cuatro ficheros generados que se tocan tienen entrada verificada en
`blueprint/production-planning/.locks/front/production-order-position.lock.json`:
`data-access/production-order-position.graphql.ts`,
`features/production-order-position-form-embed.component.ts`,
`features/production-order-position-form.component.ts` y
`features/production-order-position-list.component.ts`. Los locks son **por módulo** y no se
consultan entre sí, así que la comprobación se hace en el lock del módulo dueño; aquí los cuatro son
del mismo módulo. Con entrada en el lock, un `catalyst generate --force` posterior compara contra el
`.origin` y deja el conflicto a la vista en vez de pisar en silencio — **HR-CODEGEN-001** COMPLY: el
generado se edita en sitio, nunca se crea un módulo o componente paralelo (eso sería el
shadow-module antipattern de HR-MODULES-001).

Se sabe de antemano que el próximo regen dejará hunks de conflicto en el modelo de los dos
formularios (el campo `accountIds` no lo emite la plantilla del CLI) y en el bloque de documentos
adicionales del `graphql.ts`. Es conflicto esperado, de reconciliación manual trozo a trozo — nunca
un accept masivo sobre el directorio. El arreglo de raíz viviría en la plantilla del CLI, que es
Framework mode y está fuera de alcance (**HR-MODES-001** COMPLY).

### D8 — i18n: se reutiliza la clave existente

`t('production-planning.production-order-position.Accounts')` para la etiqueta del campo —
"Operarios" / "Operators", ya presente en los dos idiomas
(`frontend/public/i18n/production-planning/{es,en}.json:155`) —, más `t('Select')` como placeholder
y `t('NoResults')` como `emptyMessage`, ambos del diccionario global. **No se añade ninguna clave**,
así que no hay riesgo de `missingKey` ni de desincronizar es/en.

La etiqueta de cada **opción** no pasa por transloco: es dato (D4).

### D9 — Estrategia de test y runner

Runner: **`pnpm --filter aurora-front test`** (paquete `aurora-front`, builder
`@angular/build:unit-test` con `runner: vitest`). Para acotar a un fichero, `--include` con globs
**relativos a la raíz del proyecto** (`frontend/`):

```bash
pnpm --filter aurora-front test -- --include "src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.spec.ts"
```

No canalizar la salida a `head`/`tail`: el pipe enmascara el exit code y un fallo se lee como verde.

Dos niveles, con TDD (rojo primero) en ambos:

1. **Funciones puras** — se amplía `production-order-position.derive.spec.ts` (sin Angular ni
   TestBed). Cubre: etiqueta `name surname (username)`; cuenta sin `name`/`surname` → etiqueta no
   vacía con el `username`; cuenta sin `name` pero con `surname` (y viceversa) sin dobles espacios;
   dos homónimas → dos etiquetas distintas; elementos nulos del array descartados;
   `initialAccountIds` con `accounts` nulo/vacío → `[]`, y descartando nulos.
2. **Modelo del formulario** — se amplía
   `production-order-position-form-embed.component.spec.ts` con TestBed + `setInput`, **sin
   `detectChanges()`**, como el piloto de Signal Forms
   `o-auth/scope/features/scope-form.component.spec.ts:1-45` (así no se dispara el cargador lazy de
   transloco y se ejercita sólo el modelo). Casos: en edición el modelo hidrata `accountIds` desde
   `initial.accounts`; el payload emitido por `save` **contiene** `accountIds` (contraste explícito
   con `equipmentSelectionKeys`, que no debe estar); y el caso de regresión de D5 — con
   `operatorOptions` vacío (input por defecto `[]`) y el efecto forzado con `TestBed.tick()`, la
   selección hidratada **sobrevive** y llega al payload. Ese último test es el que fallaría si
   alguien copiase el efecto de invalidación de equipos.

Como el builder corre vitest con `--isolate: false`, se evita `vi.mock` a nivel de módulo (es
inestable sin aislamiento); si hiciera falta doblar algo, `vi.spyOn` sobre la instancia y
`mockRestore`. En la práctica no debería hacer falta: la lógica que importa es pura.

Lo que **no** se cubre con suite automatizada, por coste/valor y sin precedente en el BC: el
renderizado condicional del selector y la memoización de la carga (un test de "no se consulta dos
veces" exigiría doblar Apollo). Se cubren con la puerta de verificación (`/code-review`, un pase —
tier Medium) y un smoke manual del diálogo.

### D10 — Los dos gemelos reciben la misma personalización, sin suite propia el standalone

El formulario embebido es el camino real de uso (el diálogo del detalle de la campaña); el
standalone recibe la misma personalización por paridad, como en el change anterior. Al ser réplica
de lógica ya cubierta por los tests de D9 niveles 1 y 2, no lleva suite propia; lo que hay que
verificar es que **no divergen**: mismo nombre de input, mismo campo de modelo, misma hidratación,
mismo payload.

No se extrae composable para esto (ver D4): lo compartido son dos funciones puras, y compartirlas ya
es el import del `derive`. Extraer un composable sin estado reactivo que envolver sería indirección
sin ganancia — la regla "declarativo antes que indirección".

### D11 — Hallazgo post-implementación: la carga en edición faltaba una relación en el `constraint`, no en Drizzle

Verificación en vivo (navegador contra el backend real) mostró `initial.accounts` llegando `null`
en modo edición pese a que el fragmento GraphQL selecciona `accounts { id … }`
(`production-order-position.graphql.ts:68-82`). La hipótesis de partida — "falta declarar la
relación m2m en `production-planning.relations.ts`" — se descartó leyendo el código: esa relación
es **cross-BC** (`productionPlanningProductionOrderPosition.accounts` apunta a `iamAccount`, que
vive en el BC `iam`), y por convención ya documentada del propio proyecto
(`backend/src/@config/drizzle/aurora-drizzle-schema.ts`, cabecera del bloque
`crossBcRelations`) una relación cuya tabla destino pertenece a otro BC **no puede** declararse en
el fichero por-BC generado (`defineRelations` solo conoce el schema del propio BC) — tiene que ir
en `crossBcRelations`, contra el schema fusionado. Esa entrada exacta
(`productionPlanningProductionOrderPosition.accounts: r.many.iamAccount({ … .through(…) })`) ya
existe ahí desde el commit `b45c4dbc2` (el commit que dio de alta el propio BC). Añadirla de nuevo
en `production-planning.relations.ts` habría sido además imposible: ese `defineRelations` se
construye sobre `productionPlanningSchema`, que no incluye `iamAccount`.

La causa real es la documentada por la skill `catalyst-field-schema`
(`references/query-statement.md`, sección "Constant `relations`-only constraint"): **la selección
de campos GraphQL no dispara el eager-load por sí sola — `relations` hay que pasarlo explícito en
el `constraint` del lado servidor.** `onEdit()` en `production-order-position-list.component.ts` ya
pasaba `constraint: { relations: { productionOrderHeader: true } }` (necesario para resolver el
centro del formulario standalone, `design.md` D5.2 del change anterior) pero nunca pidió `accounts:
true`. Drizzle nunca cargaba esa relación, y como el campo es nullable en el esquema GraphQL
(`accounts?: Maybe<Array<Maybe<IamAccount>>>`, `aurora.types.ts:4971`) no había error — `null` en
silencio, exactamente el síntoma reportado.

**Arreglo**: una línea, en el mismo objeto ya existente:

```ts
const obj = await this.shell.fetchForEdit(productionOrderPosition.id, {
  constraint: { relations: { productionOrderHeader: true, accounts: true } },
});
```

**Por qué no hay cambio de backend en este change.** El diagnóstico correcto exigía leer
`aurora-drizzle-schema.ts` completo (no solo el fichero por-BC) y su historial de git antes de
tocar nada — exactamente lo que pide el core rule del CLAUDE.md raíz: "Never agree without
verifying". No hay tarea de backend en `tasks.md` §1 que sobreviva a este hallazgo; la
verificación de las dos ramas de `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` (tarea 1.4/6.5) sigue
siendo puramente de comportamiento en runtime, no de código.

### D12 — Guarda "catálogo vacío no toca el pivote": `accountIds` se omite, no se envía vacío

D3 estableció que `accountIds` es un campo de contrato que **no** se elimina del payload, al
contrario que `equipmentSelectionKeys`. Eso sigue siendo cierto cuando el formulario puede
representar el campo. El hallazgo D11 expone el caso en el que no puede: si el catálogo de
operarios llega vacío (rol no configurado/inactivo, `PRODUCTION_PLANNING_OPERATOR_ROLE_ID`) el
selector no se renderiza (D6), así que el usuario no pudo haber tocado `accountIds` en ese envío —
pero antes de este cambio el modelo igualmente lo incluía en el payload como el array hidratado (o
`[]` en alta), y `updatedByIdAggregateHook`
(`production-planning-drizzle-production-order-position.repository.ts:72-121`) reconcilia
**cualquier** array recibido, vacío incluido, como "estos son los operarios, borra el resto". Antes
del fix D11 esto ya era un riesgo real de pérdida de datos con cualquier edición del lote; D12 lo
cierra por el lado del payload, en dos capas independientes que no deben confundirse:

1. **D11 (relación)** hace que `initial.accounts` llegue poblado, así que el modelo hidrata lo
   correcto.
2. **D12 (guarda de envío)** hace que, si por cualquier motivo el catálogo no está disponible en el
   momento del envío — la rama documentada de 1.4/6.5, o una regresión futura que reintroduzca D11
   — el payload nunca lleve una versión de `accountIds` que el usuario no pudo verificar.

Regla exacta en `submit()` de los dos formularios gemelos:

```ts
const { equipmentSelectionKeys, accountIds, ...rest } = this.model();
const payload = {
  ...rest,
  equipments: /* … */,
  ...(this.operatorOptions().length > 0 && (this.mode() === 'edit' || accountIds.length > 0)
    ? { accountIds }
    : {}),
  /* … */
} as unknown as ProductionPlanningProductionOrderPosition;
```

- **Catálogo vacío** (`operatorOptions().length === 0`) → se omite siempre, en alta o en edición:
  "absent field = do not touch the pivot".
- **Catálogo disponible, modo edición** → se envía siempre, selección vacía incluida: "deseleccionar
  a todos" sigue siendo una operación explícita y válida (spec: "Retirar a todos los operarios deja
  el lote sin asignación").
- **Catálogo disponible, modo alta, sin selección** → se omite; no aporta nada frente a
  `createdAggregateHook`, que ya ignora un array vacío (`aggregate.accountIds.length > 0`), y evita
  una clave superflua en el payload de alta.

**TDD**: `production-order-position-form-embed.component.spec.ts` gana el caso rojo→verde "catálogo
vacío en edición → el payload no lleva `accountIds`" (reutiliza el montaje del test D5 existente,
que pasa a documentar dos cosas a la vez: el modelo no se poda — D5 — y el envío tampoco toca el
pivote — D12) más dos casos de alta (con y sin selección). El formulario standalone recibe la misma
guarda sin suite propia, por el mismo criterio que D10.

**Verificación en vivo**: confirmada end-to-end contra el backend real — alta con dos operarios,
reapertura con los dos preseleccionados, edición que retira y añade a la vez, y deselección total,
las tres ramas de `updatedByIdAggregateHook` reconciliando correctamente tras el fix D11. La rama de
catálogo vacío (D12/1.4/6.5) se verificó parcialmente: el proceso del backend en marcha ya tenía la
clave `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` cacheada como activa antes de esta sesión (caché
cache-first con TTL infinito, sin revalidación), así que desactivarla en caliente no cambió la
oferta — comportamiento esperado y documentado, no un fallo del fix. La clave se restauró a activa
al terminar; no se reinició el proceso.

## Risks / Trade-offs

- **Un id asignado que no está en la oferta se pierde al primer clic.** `onValueChange` reescribe el
  modelo con sólo lo que la oferta reconoce (ver Context), así que si a un operario le retiran el rol
  después de asignarlo, su chip no se pinta y cualquier interacción con el selector lo desasigna →
  *Mitigación*: no se corrige aquí. Es el mismo trade-off que ya tiene `roomIds` con una sala de otro
  centro, y "arreglarlo" (preservar ids invisibles al escribir) obligaría a tocar
  `au-multiple-search-select` en `@aurora`, que es Framework mode. Sin interacción no hay pérdida, y
  con el catálogo vacío el selector no se renderiza, así que no hay clic posible.
- **El catálogo memoizado envejece dentro de la sesión.** Un cambio de rol mientras la pantalla está
  abierta no se refleja → *Mitigación*: aceptado por diseño (D2); el catálogo de operarios es
  estable y la siguiente navegación recarga.
- **Chips vacíos durante el primer render en edición.** El modelo tiene los ids antes de que llegue
  el catálogo, y los chips se pintan por lookup contra la oferta → *Mitigación*: ninguna necesaria;
  la consulta se dispara al abrir y resuelve en un viaje, y **nada poda el modelo mientras tanto**
  (D5). El síntoma es un instante sin chips, no una pérdida de dato.
- **Nombre de operación duplicado en el codegen.** Dos documentos con el mismo `query <Nombre>`
  rompen `graphql:types` → *Mitigación*: el sufijo `ForProductionOrderPosition` (D1) y la tarea
  explícita de regenerar tipos antes de cablear la UI.
- **Copiar el efecto de invalidación de equipos.** Es el error más probable de esta
  implementación, y borra datos en silencio → *Mitigación*: D5 lo declara, el test de regresión de
  D9 nivel 2 lo detecta, y la puerta `/code-review` debe rechazar cualquier `effect()` que escriba
  `accountIds`.
- **Clave huérfana en el payload.** Un futuro editor que añada un campo auxiliar al modelo y copie
  el spread del submit rompe la mutación → *Mitigación*: el test del payload (D9 nivel 2) cubre qué
  claves viajan; `accountIds` **debe** estar y las auxiliares **no**.
- **Catálogos grandes.** `au-multiple-search-select` precarga todas las opciones (rango sano 20–500
  según su story) y el catálogo de operarios no está acotado por centro → *Mitigación*: el filtro
  por rol acota fuerte en la práctica. Si una instalación llegara a cientos de operarios, la salida
  documentada es `au-async-multiple-search-select`, un cambio local de plantilla.
- **La oferta filtra, la escritura no valida** (límite D8 de `proposal.md`) → *Mitigación*: ninguna
  en este alcance; queda declarado como requisito explícito en el spec y como regla de negocio nueva
  para que esté en el catálogo y no en la memoria de nadie.
- **Regen sobre los cuatro ficheros.** Habrá hunks de conflicto seguros → *Mitigación*: cobertura de
  lock verificada (D7) y regiones `#region AI customizations` que hacen el hunk legible;
  reconciliación trozo a trozo.
- **Revertir los cambios sin commitear del working tree** (input group `Kg` y el grid de los dos
  formularios) al editar esos mismos ficheros → *Mitigación*: declarado en Context; el diff final
  debe contener los dos conjuntos de cambios, no uno.

## Migration Plan

No hay migración de datos: el pivote `account_production_order_position` ya existe y los lotes
creados quedan sin operarios asignados, que es su estado actual. Nada que desplegar fuera del bundle
de frontend (el `prebuild` regenera los tipos GraphQL, así que el nombre nuevo de operación entra
solo). Rollback = revertir el commit de frontend; el backend no cambia y sigue aceptando
`accountIds` como hasta ahora.
