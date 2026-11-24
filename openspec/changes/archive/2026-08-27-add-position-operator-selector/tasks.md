> **TDD activo (tier Medium).** Las tareas marcadas **ROJO** / **VERDE** siguen el ciclo rojo →
> verde → refactor: la tarea de test **precede** a la de implementación y hay que **ver el test
> fallar** antes de escribir código. Runner:
> `pnpm --filter aurora-front test -- --include "<ruta relativa a frontend/>"`.
> No canalizar la salida a `head`/`tail`: el pipe enmascara el exit code y un fallo se lee como
> verde.
>
> Referencias: qué construir → `specs/production-position-resource-assignment/spec.md`; cómo →
> `design.md` (D1–D10).
>
> **Antes de tocar nada**: el working tree ya tiene cambios sin commitear del usuario en los dos
> formularios gemelos (grupo de input `Kg` sobre `totalEstimatedWeight` y redistribución del grid).
> Son trabajo aprobado que viaja en el mismo commit — **no revertirlos ni "restaurar" el fichero**
> (`design.md` — Context).
>
> **Sin puerta de `/security-review`**: la superficie de seguridad no se toca (no hay guards, ni
> `@Auth`, ni permisos, ni secretos, ni endpoints nuevos; el catálogo de operarios lo resuelve un
> endpoint de backend que ya existe y no se modifica). La puerta es por superficie, no por change.

## 1. Documento GraphQL del catálogo de operarios

- [x] 1.1 En `production-order-position/data-access/production-order-position.graphql.ts`, dentro de
      `#region AI customizations`, declarar el documento estático
      `ProductionPlanningGetOperatorAccountsForProductionOrderPosition` **sin argumentos** (la forma
      real del schema, `aurora.types.ts:5476`) sobre el campo
      `productionPlanningGetOperatorAccountsProductionOrderPosition`, seleccionando `id`,
      `username`, `email`, `name` y `surname` (`design.md` D1). El nombre de la operación debe ser
      único en todo el frontend: `ProductionPlanningGetOperatorAccountsForPlanner` ya está tomado por
      el módulo `planner`.
- [x] 1.2 Actualizar el comentario de las líneas 210-217 del mismo fichero: hoy afirma que el campo
      no tiene consumidor en este módulo y que el documento del `planner` cubre la necesidad. Deja
      constancia de que el diálogo del lote tiene ahora su propio documento, con la forma
      argument-less correcta, y de por qué no se reutiliza el del `planner` (`design.md` D1).
- [x] 1.3 Regenerar tipos: `pnpm --filter aurora-front graphql:types`. Comprobar que aparece
      `ProductionPlanningGetOperatorAccountsForProductionOrderPositionQuery` en
      `frontend/src/app/aurora.types.ts` y que el codegen **no** reporta nombre de operación
      duplicado. Si lo reporta, **parar**: el nombre elegido colisiona.
- [ ] 1.4 Verificar contra el backend en marcha, con una consulta manual, que el campo devuelve las
      cuentas con el rol de operario cuando la clave `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` está
      sembrada y activa (`production-planning.seed.ts:593`), y `[]` — sin error — cuando no lo está
      (`production-planning-get-operator-accounts-production-order-position.handler.ts:29-39`). Es la
      comprobación de las dos ramas del requisito "Sin catálogo de operarios no se ofrece la
      selección". **Parcialmente verificado (sesión de live-verification, `design.md` D12):** la
      rama activa se confirmó en vivo (el selector ofreció las 3 cuentas sembradas con el rol). La
      rama inactiva NO se pudo observar: el proceso `nest --watch` ya tenía la clave cacheada como
      activa antes de esta sesión, y el caché de `tools.key-value` es cache-first con TTL infinito
      (sin revalidación) — desactivar la clave en caliente no cambió la oferta, comportamiento
      esperado y no un fallo del fix. La clave se restauró a activa al terminar; no se reinició el
      proceso (instrucción explícita de no reiniciar servidores). Rama inactiva pendiente de
      verificar en el siguiente arranque en frío del backend.

## 2. Lógica pura: etiqueta e hidratación (TDD)

- [x] 2.1 **ROJO** — Ampliar
      `production-order-position/data-access/production-order-position.derive.spec.ts` (sin Angular
      ni TestBed) con los casos de `design.md` D9 nivel 1: `operatorAccountOptions` compone la
      etiqueta `name surname (username)`; una cuenta sin `name` ni `surname` produce etiqueta **no
      vacía** con su `username`; una cuenta con sólo `name` o sólo `surname` no produce dobles
      espacios ni espacios sobrantes; dos cuentas homónimas con distinto `username` producen dos
      etiquetas distintas; los elementos nulos del array de entrada se descartan (el schema los
      declara `Maybe`); y `initialAccountIds` devuelve los `id` de `initial.accounts`, `[]` con
      `null`/`undefined`/array vacío, y descarta nulos. Ejecutar y **verificar que falla**.
- [x] 2.2 **VERDE** — Implementar `operatorAccountOptions` e `initialAccountIds` en
      `production-order-position.derive.ts` (fichero existente, puro, **sin imports de Angular**),
      con el retorno declarado localmente como `{ value: string; label: string }[]` — asignable
      estructuralmente a `Option` sin importar `@aurora/components` (`design.md` D4). Ejecutar hasta
      verde.

## 3. Carga del catálogo en el listado del lote

- [x] 3.1 En `production-order-position-list.component.ts`, dentro de
      `#region AI customizations`: añadir el `useGraphqlGet<ProductionPlanningOperatorAccount>` con
      el documento de la tarea 1.1 y la clave
      `'productionPlanningGetOperatorAccountsProductionOrderPosition'`, y el `computed()` que expone
      la oferta ya mapeada con `operatorAccountOptions` (import por **ruta relativa**
      `../data-access/production-order-position.derive`, nunca por el barrel generado
      `data-access/index.ts` — HR-BARRELS-001 caso 6).
- [x] 3.2 Añadir la carga perezosa **memoizada con un flag booleano** (`design.md` D2): una señal
      `operatorAccountsLoaded` que se pone a `true` **antes** de suscribirse, para que dos aperturas
      rápidas no lancen dos consultas. **No** reutilizar `shouldLoadDialogOptions` ni parametrizar
      por centro: el catálogo de operarios es global y no depende del centro de producción.
- [x] 3.3 Disparar la carga desde `onNew()` (líneas 454-461) y `onEdit()` (463-475), junto a la
      llamada ya existente a `loadDialogOptions()`.
- [x] 3.4 Pasar la oferta como `input()` a **ambos** formularios del diálogo
      (`au-production-order-position-form-embed`, líneas 180-189, y
      `au-production-order-position-form`, 214-222), igual que se pasan `[roomOptions]` y
      `[equipmentOptions]`.

## 4. Selector en el formulario embebido (TDD sobre el modelo)

- [x] 4.1 **ROJO** — Ampliar
      `production-order-position/features/production-order-position-form-embed.component.spec.ts`
      (TestBed + `setInput`, **sin `detectChanges()`**, patrón de
      `o-auth/scope/features/scope-form.component.spec.ts:1-45`) con los casos de `design.md` D9
      nivel 2: en modo edición el modelo hidrata `accountIds` desde `initial.accounts`; el payload
      emitido por `save` **contiene** `accountIds` y **no** contiene `equipmentSelectionKeys`; y el
      **test de regresión de D5** — con la oferta de operarios vacía (input por defecto `[]`) y el
      ciclo de efectos forzado con `TestBed.tick()`, la selección hidratada **sobrevive** y llega al
      payload. Ejecutar y verificar que falla.
- [x] 4.2 **VERDE** — En `production-order-position-form-embed.component.ts`, dentro de
      `#region AI customizations`: `input()` para la oferta de operarios, campo
      `accountIds: string[]` en el modelo hidratado con `initialAccountIds(init?.accounts)`, y
      `submit()` que **conserva** `accountIds` en el payload — al contrario que
      `equipmentSelectionKeys`, que se elimina porque el input de GraphQL no lo declara
      (`design.md` D3). **NO** añadir ningún `effect()` de invalidación para operarios
      (`design.md` D5): no hay cascada y un efecto así borraría la asignación antes de que llegue el
      catálogo. Ejecutar hasta verde.
- [x] 4.3 Añadir el `hlm-field` a la plantilla con `md:col-span-3`, después del de equipos
      (`design.md` D6): `au-multiple-search-select` con `[formField]="signalForm.accountIds"`,
      `[options]` = la oferta ya mapeada (**sin** el pipe `| toOptions`, porque las opciones ya
      vienen como `{ value, label }`), `[placeholder]="t('Select')"`,
      `[emptyMessage]="t('NoResults')"` y etiqueta
      `t('production-planning.production-order-position.Accounts')` — clave existente en es y en, no
      se añade ninguna (`design.md` D8). Envolver el bloque en `@if` sobre "la oferta tiene al menos
      una opción".
- [x] 4.4 Verificar que `MultipleSearchSelect` ya está en los `imports` del `@Component` (lo está,
      por los selectores de salas y equipos) y que no se ha colado ningún import nuevo por deep-path
      a `@aurora/components/...` en vez de `from '@aurora'` (HR-BARRELS-001).

## 5. Paridad en el formulario standalone

- [x] 5.1 Replicar en `production-order-position-form.component.ts` la misma personalización de las
      tareas 4.2 y 4.3, dentro de `#region AI customizations`. Al ser réplica de lógica ya cubierta
      por las suites de las tareas 2 y 4.1 no lleva suite propia; lo que hay que verificar es que
      **no divergen**: mismo nombre de input, mismo campo de modelo, misma hidratación, mismo
      payload (`design.md` D10).

## 6. Verificación funcional y de regen

- [x] 6.1 Compilar de verdad: `pnpm --filter aurora-front build`. `tsc --noEmit` en este frontend
      compila 0 ficheros y da un verde falso — no sirve como prueba.
- [x] 6.2 Suite completa del frontend en verde: `pnpm --filter aurora-front test`.
- [x] 6.3 Smoke manual del diálogo en el detalle de una campaña: el selector de operarios aparece
      con las cuentas del rol; las etiquetas muestran `nombre apellidos (usuario)`; el botón Guardar
      se habilita al tocar el selector; tras guardar, reabrir en edición muestra los operarios
      preseleccionados; deseleccionar a todos y guardar deja el lote sin operarios. Comprobar además
      que **reabrir el diálogo no dispara una segunda consulta** del catálogo (pestaña Red del
      navegador) — es el requisito "Una sola consulta del catálogo de operarios".
- [x] 6.4 Comprobar en la base de datos (o releyendo el lote) que el pivote
      `account_production_order_position` refleja exactamente la selección tras un alta, tras una
      edición que añade y retira a la vez, y tras deseleccionar a todos — las tres ramas de
      `updatedByIdAggregateHook`
      (`production-planning-drizzle-production-order-position.repository.ts:72-121`).
      **Verificado en vivo** (navegador contra backend real, `design.md` D11/D12): creado el lote
      `QA-operator-test` con 2 operarios → reabrir muestra los 2 preseleccionados (confirma el fix
      D11: `initial.accounts` ya llega poblado); retirar uno y guardar → reabrir muestra solo el que
      queda; editar añadiendo uno nuevo y retirando el existente a la vez → reabrir refleja
      exactamente el cambio; deseleccionar a todos y guardar → reabrir muestra el selector vacío. Las
      tres ramas del hook reconcilian correctamente. Lote de prueba eliminado al finalizar
      (`Eliminado correctamente`); entorno compartido restaurado a su estado previo.
- [ ] 6.5 Smoke de la puerta de catálogo vacío: desactivar (o desapuntar) la clave
      `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` y comprobar que el diálogo se abre **sin** el selector
      de operarios, **sin** error visible, que el resto del formulario sigue guardando, y que un lote
      con operarios ya asignados los **conserva** al guardar. **No observable en esta sesión** por el
      mismo motivo que 1.4: caché cache-first con TTL infinito ya caliente con la clave activa antes
      de esta sesión. El selector siguió ofreciendo las 3 cuentas tras desactivar la clave —
      comportamiento de caché esperado, no un fallo. La guarda de envío (`design.md` D12) que hace
      que "conserva la asignación" siga siendo cierta cuando el catálogo SÍ llega vacío está cubierta
      por TDD (tarea 8.3/8.4) aunque este smoke manual de extremo a extremo quede pendiente de un
      arranque en frío. Clave restaurada a activa; no se reinició el proceso.
- [x] 6.6 Confirmar que los cuatro ficheros generados tocados siguen teniendo entrada en
      `blueprint/production-planning/.locks/front/production-order-position.lock.json` y que cada bloque
      nuevo está delimitado por `#region AI customizations` / `#endregion` (HR-CODEGEN-001,
      `design.md` D7).

## 7. Hallazgo post-implementación: hidratación en edición y guarda de envío (`design.md` D11, D12)

> Añadida tras la implementación inicial (tareas 1-6), a partir de una pérdida de datos detectada
> por verificación en vivo: `initial.accounts` llegaba `null` en modo edición.

- [x] 7.1 **Diagnóstico antes de tocar código**: confirmar si la relación m2m
      `productionPlanningProductionOrderPosition.accounts → iamAccount` está declarada en Drizzle
      antes de asumir un fix en `production-planning.relations.ts`. Leído el fichero por-BC (no la
      declara — correcto, es cross-BC) y `backend/src/@config/drizzle/aurora-drizzle-schema.ts`
      (SÍ la declara, en `crossBcRelations`, desde el commit `b45c4dbc2`). Conclusión: **no hace
      falta ningún cambio de backend** (`design.md` D11).
- [x] 7.2 **Fix real**: en `production-order-position-list.component.ts`, dentro de
      `#region AI customizations`, `onEdit()` añade `accounts: true` al mismo
      `constraint.relations` que ya pedía `productionOrderHeader: true` (`design.md` D11).
- [x] 7.3 **ROJO** — Ampliar `production-order-position-form-embed.component.spec.ts` con los casos
      de la guarda de envío (`design.md` D12): edición con catálogo vacío → el payload no lleva
      `accountIds` (reescribe el test D5 existente, que pasa a cubrir dos cosas: el modelo no se
      poda, y el envío tampoco toca el pivote); alta sin selección con catálogo disponible → sin
      `accountIds`; alta con selección → con `accountIds`. Ejecutar y verificar que falla.
- [x] 7.4 **VERDE** — Implementar la guarda en `submit()` de los dos formularios gemelos
      (`design.md` D12): `accountIds` se omite del payload cuando `operatorOptions().length === 0`,
      y en modo alta también cuando no hay selección. El formulario standalone recibe la misma
      guarda sin suite propia (mismo criterio que D10 — réplica de lógica ya cubierta). Ejecutar
      hasta verde.
- [x] 7.5 **Verificación en vivo end-to-end** (navegador contra backend real) — ver 6.4.
- [x] 7.6 Artefactos de OpenSpec actualizados: `proposal.md` (Why, What Changes, Impact),
      `design.md` (D11, D12), `spec.md` (nuevo escenario "Catálogo vacío en edición no borra la
      asignación existente" en el requisito de inicialización), `tasks.md` (esta sección y 1.4/6.4/
      6.5).
- [x] 7.7 Evidencia de cierre: `pnpm --filter aurora-front build` exit 0;
      `pnpm --filter aurora-front test` — 135 ficheros, 1607 tests, exit 0 (subía de 1605 tras
      añadir los casos de 7.3).

## 8. Puertas de calidad y cierre

- [x] 8.1 **En contexto fresco, no por quien implementó**: `/code-review` sobre el diff del change
      (puerta del tier Medium). El review debe juzgar la CALIDAD de los tests, no su presencia: por
      cada test nuevo, ¿fallaría si rompo la lógica que cubre? Además, tres comprobaciones dirigidas:
      (a) que **ningún** `effect()` escriba `accountIds` (`design.md` D5); (b) que `accountIds`
      **siga** en el payload del submit y que ninguna clave auxiliar se cuele en él, salvo cuando la
      guarda D12 la omite deliberadamente; (c) que la etiqueta de la opción se componga en el
      `derive` y no en la plantilla de ninguno de los dos gemelos. Arreglar los hallazgos
      confirmados.
- [x] 8.2 `/opsx:archive` del change.
- [x] 8.3 Tras el archive, `/business-rules:promote` para cristalizar la regla nueva declarada en
      `proposal.md` (oferta de operarios asignables por el rol configurado, con catálogo vacío
      cuando la clave falta o está inactiva, y el límite de que la validación cubre la oferta y no la
      entrada). El script crea el scaffold con `state=proposed` y marcadores `[VERIFICAR]`: el
      enunciado y la tabla de casos los rellena una persona.
