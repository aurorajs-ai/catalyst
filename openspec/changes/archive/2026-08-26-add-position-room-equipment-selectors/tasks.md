> **TDD activo (tier Medium).** Todo lo que sigue el ciclo rojo → verde → refactor está marcado
> explícitamente: la tarea de test **precede** a la de implementación y hay que **ver el test
> fallar** antes de escribir código. Runner:
> `pnpm --filter aurora-front test -- --include "<ruta relativa a frontend/>"`.
> No canalizar la salida a `head`/`tail`: el pipe enmascara el exit code.
>
> Referencias: qué construir → `specs/production-position-resource-assignment/spec.md`; cómo →
> `design.md` (D1–D9).

## 1. Lógica pura de combinaciones, snapshot y cascada (TDD)

- [x] 1.1 **ROJO** — Crear
      `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.spec.ts`
      con los casos de `design.md` D9 nivel 1, sin Angular ni TestBed (patrón de
      `production-planning/shared/dialogs/finish-event-flow.derive.spec.ts`): ida y vuelta de la
      clave compuesta con formato y sin formato; oferta `STATIONARY` de las salas seleccionadas ∪
      `MOBILE` del centro **expandida por formato**; equipo con dos formatos → dos opciones con
      etiqueta `equipo (formato)`; equipo sin formatos → una opción con etiqueta `equipo`, sin
      sufijo; oferta vacía sin salas seleccionadas; un equipo de otro centro nunca entra;
      intersección de la selección por clave (retirar una sala saca **todas** las combinaciones de
      sus estacionarios, las de los móviles sobreviven, retirar la última sala vacía la selección);
      snapshot con una entrada por combinación, `equipmentProcesses` copiados y
      `equipmentFormatId`/`equipmentFormatName` poblados desde el formato — o en `null` para el
      equipo sin formatos; dos entradas con el mismo `equipmentId` y `equipmentFormatId` distinto;
      preservación de los **valores** de la entrada previa emparejada por el par (equipo, formato);
      entrada fresca para una combinación añadida; hidratación de claves desde el snapshot, incluidas
      dos entradas del mismo equipo; y **normalización del shape** (D11): partiendo de un `previous`
      con `__typename` dentro de `equipmentProcesses` —tal y como aparece en la fila real de la base
      de datos—, la salida no contiene ninguna clave ajena al contrato y los valores preservados
      quedan idénticos. Ejecutar y **verificar que falla** por módulo inexistente.
- [x] 1.2 **VERDE** — Crear `production-order-position.derive.ts` (puro, sin imports de Angular) con
      el tipo `PositionEquipmentEntry` / `PositionEquipments` transcrito de
      `blueprint/production-planning/production-order-position.aurora.yaml:82-108` (sin `any`) y las
      funciones `encodeEquipmentSelectionKey`, `decodeEquipmentSelectionKey`,
      `assignableEquipmentOptions`, `retainAssignableSelection`, `buildPositionEquipments`,
      `initialEquipmentSelectionKeys` (tabla de `design.md` D4). El delimitador de la clave vive
      **solo** en encode/decode: ninguna otra función ni componente lo conoce.
      `buildPositionEquipments` construye cada entrada por **proyección explícita** campo a campo
      (lista blanca), nunca con un spread del objeto de origen ni con `delete` de claves conocidas
      (D11). Ejecutar hasta verde.
- [x] 1.3 Añadir en el JSDoc de `buildPositionEquipments` la cita `@rule BR-PROD-POSITION-006`
      explicando que esa función es el productor del snapshot del que la regla extrae el conjunto
      `E`. (Opcional, no bloqueante: la cita no se enforcea; verificar el identificador con
      `pnpm br:check BR-PROD-POSITION-006` antes de escribirla.)

## 2. Datos: fragmentos y verificación de las relaciones

- [x] 2.1 En `production-order-position/data-access/production-order-position.graphql.ts` añadir
      `productionCenterId` a la sub-selección `productionOrderHeader` del fragmento (líneas 36-49),
      dentro de `#region AI customizations`.
- [x] 2.2 En `equipment/data-access/equipment.graphql.ts` añadir `equipmentFormats { id rowId name }`
      al fragmento `productionPlanningEquipmentFields` (líneas 29-51), dentro de
      `#region AI customizations` (`design.md` D10). El nombre del campo y su shape están verificados
      contra `blueprint/production-planning/equipment.aurora.yaml:127-141` y
      `equipment-format.aurora.yaml`.
- [x] 2.3 Regenerar los tipos con `pnpm --filter aurora-front graphql:types` y comprobar que
      `ProductionPlanningProductionOrderPositionFieldsFragment` expone
      `productionOrderHeader.productionCenterId` y que
      `ProductionPlanningEquipmentFieldsFragment` expone `equipmentFormats`.
- [x] 2.4 Verificar contra el backend en marcha, con consultas manuales, las dos relaciones que este
      change necesita y que fallan en silencio si el constraint falta: (a) `findByIdQuery` del lote
      devuelve `productionOrderHeader.productionCenterId` con
      `constraint: { relations: { productionOrderHeader: true } }` y `null` sin él (`design.md` D5.2);
      (b) el `getQuery` de equipment devuelve `processes` y `equipmentFormats` poblados con
      `constraint: { relations: { processes: true, equipmentFormats: true } }` (`design.md` D1). Si
      algo no coincide, **parar y reportar** antes de cablear la UI.

## 3. Carga de opciones en el listado del lote

- [x] 3.1 En `production-order-position-list.component.ts`, dentro de
      `#region AI customizations`: nuevo `input<string | null>(null)` `productionCenterId` y el
      `computed()` `resolvedCenterId` con las dos fuentes en cascada (input y
      `dialogInitial()?.productionOrderHeader?.productionCenterId`) de `design.md` D5.
- [x] 3.2 Añadir los dos `useGraphqlGet` (salas y equipos) con las configs importadas **por el
      barrel del módulo** (`from '../../room'`, `from '../../equipment'`; HR-BARRELS-001) y los
      `QueryStatement` exactos de `design.md` D1 — incluido
      `constraint: { relations: { processes: true, equipmentFormats: true } }` en la consulta de
      equipos, sin el cual ambas relaciones vuelven `null` (snapshot sin procesos y oferta sin
      formatos, los dos en silencio).
- [x] 3.3 Disparar la carga al abrir el diálogo desde `onNew()` y `onEdit()` solo cuando
      `resolvedCenterId()` no es `null`; en `onEdit()` pasar además el constraint de relación a
      `shell.fetchForEdit` (D5.2). No cachear por centro: una carga por apertura (D1).
- [x] 3.4 Pasar `[roomOptions]` y `[equipmentOptions]` a **ambos** formularios del diálogo
      (`au-production-order-position-form-embed` y `au-production-order-position-form`).

## 4. Selectores en el formulario embebido (TDD sobre el modelo)

- [x] 4.1 **ROJO** — Crear
      `production-order-position/features/production-order-position-form-embed.component.spec.ts`
      con TestBed + `setInput` y **sin `detectChanges()`**, copiando el patrón del piloto de Signal
      Forms `o-auth/scope/features/scope-form.component.spec.ts:1-45`. Casos: en modo edición el
      modelo hidrata `roomIds` desde `initial.roomIds` y `equipmentSelectionKeys` desde
      `initial.equipments` (incluido un snapshot con dos entradas del mismo equipo y formatos
      distintos); el payload emitido por `save` contiene `equipments` compuesto **y no contiene la
      clave `equipmentSelectionKeys`**; sin combinaciones seleccionadas `equipments` sale vacío o
      `null`. Ejecutar y verificar que falla.
- [x] 4.2 **VERDE** — En `production-order-position-form-embed.component.ts`, dentro de
      `#region AI customizations`: `input()` de `roomOptions` y `equipmentOptions`, campo auxiliar
      `equipmentSelectionKeys: string[]` en el modelo, tipo de `equipments` corregido a
      `PositionEquipments | null`, `computed()` de oferta delegando en `assignableEquipmentOptions`,
      `effect()` + `untracked()` de invalidación delegando en `retainAssignableSelection`
      (patrón literal de `equipment/features/equipment-form.component.ts:256-278`), y `submit()`
      que compone `equipments` con `buildPositionEquipments` y **elimina `equipmentSelectionKeys`**
      del payload (D3). Ejecutar hasta verde.
- [x] 4.3 Añadir los dos `hlm-field` a la plantilla: salas con
      `[formField]="signalForm.roomIds"` y equipos con
      `[formField]="signalForm.equipmentSelectionKeys"`, ambos con `au-multiple-search-select`,
      `[placeholder]="t('Select')"` y `[emptyMessage]="t('NoResults')"` (uso canónico de
      `iam/account/features/account-form.component.ts:273-278`). Las salas pueden usar el pipe
      `| toOptions: '{name}'`; los equipos **no**, porque sus opciones ya vienen como
      `{ value, label }` de `assignableEquipmentOptions` (la etiqueta combina equipo y formato, y el
      `value` es la clave compuesta). Etiquetas con las claves existentes
      `production-planning.production-order-position.RoomIds` y `.Equipments` (D8). El bloque de
      equipos va envuelto en `@if` sobre "hay al menos una sala seleccionada".
- [x] 4.4 Verificar que el `import` de `MultipleSearchSelect` y del pipe `toOptions` entra por
      `from '@aurora'` (barrel único del frontend, HR-BARRELS-001) y que el componente se declara en
      `imports` del `@Component`.

## 5. Paridad en el formulario standalone

- [x] 5.1 Replicar en `production-order-position-form.component.ts` la misma personalización de las
      tareas 4.2 y 4.3, dentro de `#region AI customizations`. Al ser una réplica de lógica ya
      cubierta por los tests de la tarea 1 y 4.1, no lleva suite propia; lo que hay que verificar es
      que **no divergen** (mismo nombre de inputs, mismo `submit`, misma composición del snapshot).
- [x] 5.2 En modo alta standalone no hay centro y los selectores no se renderizan: comprobar que el
      formulario sigue guardando el resto de campos sin tocar `roomIds` ni `equipments`
      (requisito "Sin centro de producción conocido no se ofrecen asignaciones").

## 6. Propagación desde el detalle de la campaña

- [x] 6.1 En `production-order-header/features/production-order-header-detail.component.ts` pasar
      `[productionCenterId]="campaign()?.productionCenterId ?? null"` a
      `au-production-order-position-list` (línea 131-135), dentro del
      `#region customizations` ya existente en ese fichero.

## 7. Verificación funcional y de regen

- [x] 7.1 Compilar de verdad: `pnpm --filter aurora-front build`. `tsc --noEmit` en este frontend
      compila 0 ficheros y da un verde falso — no sirve como prueba.
- [x] 7.2 Suite completa del frontend en verde: `pnpm --filter aurora-front test`.
- [x] 7.3 Smoke manual del diálogo en el detalle de una campaña: sin salas no hay selector de
      equipos; al elegir sala aparecen las combinaciones de sus estacionarios más las de los móviles
      del centro; un equipo con dos formatos aparece como dos opciones distinguibles y ambas pueden
      seleccionarse a la vez; un equipo sin formatos aparece una sola vez sin sufijo; al retirar una
      sala caen todas las combinaciones de sus estacionarios y sobreviven las de los móviles; el
      botón Guardar se habilita al tocar cualquiera de los dos selectores; tras guardar, reabrir en
      edición muestra la selección preservada, incluidas las dos combinaciones del mismo equipo.
- [x] 7.4 Comprobar en la base de datos (o releyendo el lote) que `equipments` quedó con el shape
      exacto del YAML — una entrada por combinación, con `equipmentFormatId`/`equipmentFormatName`
      poblados y **sin claves ajenas** — y que
      `production-planning/production-order-position/get-processes` devuelve ahora los procesos de los
      equipos asignados: es la comprobación de extremo a extremo de que **BR-PROD-POSITION-006** por
      fin resuelve con `E ≠ ∅`.
- [x] 7.5 Confirmar que los seis ficheros generados tocados siguen teniendo entrada en los tres locks
      implicados
      (`blueprint/production-planning/.locks/front/{production-order-position,production-order-header,equipment}.lock.json`)
      y que cada bloque nuevo está delimitado por `#region AI customizations` / `#endregion`
      (HR-CODEGEN-001).

## 8. Puertas de calidad y cierre

- [x] 8.1 **En contexto fresco, no por quien implementó**: `/code-review` sobre el diff del change
      (puerta del tier Medium). El review debe juzgar la CALIDAD de los tests, no su presencia: por
      cada test nuevo, ¿fallaría si rompo la lógica que cubre? Además, dos comprobaciones dirigidas:
      que nadie construya ni parsee la clave compuesta fuera de encode/decode (D3), y que el snapshot
      se componga por proyección explícita y no por spread (D11). Arreglar los hallazgos confirmados.
- [x] 8.1b **TDD** — Columna `equipments` del listado renderizaba `[object Object]` (array de
      objetos sobre el cell genérico de texto). Test rojo primero en
      `production-order-position.derive.spec.ts` para `formatPositionEquipmentsLabel` (equipo con
      formato, equipo sin formato, varias entradas unidas por coma, snapshot vacío/nulo → cadena
      vacía); implementación en `production-order-position.derive.ts`; celda de la columna
      `equipments` en `production-order-position.columns.ts` actualizada dentro de
      `#region AI customizations` (`design.md` D13). La columna `roomIds` usa el mismo cell
      genérico y muestra UUID crudos, no nombres — reportado, NO corregido: el fragmento del lote
      no trae la relación `rooms`, solo el FK escalar.
- [x] 8.2 `/opsx:archive` del change.
- [x] 8.3 Tras el archive, `/business-rules:promote` para cristalizar las dos reglas nuevas
      declaradas en `proposal.md` (oferta de combinaciones equipo × formato asignables; refresco del
      snapshot solo en reasignación, con normalización del shape). El script crea los scaffolds con
      `state=proposed` y marcadores `[VERIFICAR]`: el enunciado y la tabla de casos los rellena una
      persona.
