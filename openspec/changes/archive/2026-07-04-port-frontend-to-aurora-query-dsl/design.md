## Context

`aurora-catalyst/frontend` (paquete `aurora-front`, Angular 22 + Apollo GraphQL) construye hoy sus queries de datos en la forma **Sequelize-shaped** que el backend consumía hasta F3. Tras el cutover de F3 (archivada 2026-07-03), el backend corre 100% sobre Drizzle y su contrato de wire es `AuroraQueryStatementInput` (el **Aurora Query DSL** de F1). El frontend todavía emite el contrato viejo → **toda llamada de listado/find/paginate falla** contra el backend de F3. Estado verificado sobre el código (2026-07-03):

- **Librería builder (`frontend/src/@aurora/components/data-table/lib/`)** — 5 ficheros fuente + helpers:
  - `build-sort-order.ts`: devuelve `string[][]` con fallback determinista (`[['name','ASC'],['rowId','DESC']]`); delega en `toSequelizeOrderEntry`.
  - `build-search-where.ts`: envuelve en `{ [Operator.or]: [...] }` con `{ [toSequelizeWhereKey(col)]: { [Operator.iLike]: '%v%' } }`.
  - `build-filter-where.ts`: mapea operadores de UI a `Operator.*`, combina con `{ [Operator.and]: [...] }`.
  - `nested-column.ts`: `toSequelizeWhereKey` (`col.a.b`→`$col.a.b$`) y `toSequelizeOrderEntry` (`['a.b',dir]`→`['a','b',dir]`).
  - `get-relation-includes.ts`: produce árboles `include` Sequelize (`[{ association, include }]`) por deep-merge.
  - `column-helpers.ts` + los 4 spec files (`build-*.spec.ts`, `get-relation-includes.spec.ts`).
- **Capa de composición** — `@aurora/composables/presets/use-paginated-data-table.ts` (compone `searchWhere`+`filterWhere`+`constraintWhere` vía `{ [Operator.and]: [...] }`; llama `buildSortOrder`, pasa `include` de `relationIncludes()`), `use-pivot-membership.ts` (unlink compuesto vía `{ [Operator.or]: [...] }`), `@aurora/lib/use-async-search-list.ts` (reusa `buildSearchWhere`/`buildSortOrder`).
- **Usos escritos a mano (producción)** — `iam/role/features/role-detail.component.ts` (`{ id: { [Operator.in]: [...] } }`), `iam/widgets/iam.widgets.ts` + `hub/launchpad/features/hub-launchpad.component.ts` (`{ isActive: { [Operator.eq]: true } }`), `o-auth/widgets/o-auth.widgets.ts` (`order: [['createdAt','DESC']]`). El fixture `grid-select-multiple-elements.stories.ts` usa `where: { roleId }` (igualdad desnuda, idéntica en ambos formatos).
- **Contrato de wire** — `frontend/src/app/aurora.types.ts` es output de graphql-codegen (`graphql:types` = `graphql-codegen`, schema `../backend/src/**/*.graphql`); hoy tipa `constraint?/query?: InputMaybe<QueryStatement>` (stale, generado pre-F3). Los **34** documentos de operación `*.graphql.ts` (`@aurora-catalyst-generated`) declaran `$query: QueryStatement` / `$constraint: QueryStatement` en su SDL `gql`. El backend de F3 renombró el input a `AuroraQueryStatementInput` (`core.graphql` líneas 55/375 verificadas).
- **Operador enum** — `Operator` (strings en corchetes: `[iLike]`, `[or]`, …) vive en el npm externo `@aurorajs.dev/core-front`, consumido vía `file:../../aurora-core-front/dist` (verificado en `package.json:30`).
- **Plantillas de la CLI (`aurora-catalyst-cli`)** — codegen `.eta` (`__module_name__.graphql.ts.eta` con `$query: QueryStatement`; `__module_name__.resolvers.ts.eta` + `-list.component.ts.eta` con `buildSortOrder`; `.columns.ts.eta` con comentarios `toSequelizeWhereKey`/`$a.b$`; `-detail.component.ts.eta` con `[Operator.in]`) + scaffolds init-only planos (`frontend/application/.../data-table/lib/*` y `frontend/packages/**/data-access/*.graphql.ts`).
- **Drift descubierto en apply (tarea 1.2, 2026-07-03)** — el inventario anterior omitía **18 ficheros consumidores `@aurora-catalyst-generated`** de la forma array Sequelize: 9 `*.resolvers.ts` + 7 `*-list.component.ts` que consumen `getRelationIncludes` con chequeo `.length`, y 2 literales hardcodeados `constraint: { include: [{ association: 'applications' }] }` en o-auth client. Rompen en build al cambiar el retorno del helper al nodo `relations` (objeto/`undefined`); materializados como grupo 6b de tasks.md (TDD exento por artefacto CLI; verificación = build gate grupo 8 + E2E).

Esta es la **Fase 4 (F4) — el cierre de la ventana de rotura del wire**. Las decisiones de contrato del DSL vienen de F1 (D2/D4/D6/D7) y no se reabren. El punto que gobierna la fase: F4 debe casar el frontend con el backend de F3 para que `feat/drizzle-cutover` (F3+F4) sea mergeable en una ventana coordinada.

## Goals / Non-Goals

**Goals:**

- Portar la librería builder de `@aurora/components/data-table/lib/` del formato Sequelize al Aurora Query DSL (order dot-path `[{field,dir}]`, relaciones anidadas EXISTS en `where`, claves de operador desnudas, nodo `relations` en vez de `include`), con sus specs reescritas al contrato DSL.
- Alojar el vocabulario de operadores DSL + los tipos `AuroraQueryStatement`/`where`/`order` **localmente en `@aurora`** (D1), retirando la import de `Operator` de `@aurorajs.dev/core-front` de cada fichero portado.
- Portar la capa de composición (`usePaginatedDataTable`, `usePivotMembership`, `useAsyncSearchList`) y los ~4 usos hand-written a las claves desnudas del DSL, preservando la semántica observable.
- Actualizar los 34 `*.graphql.ts` (arg SDL → `AuroraQueryStatementInput`) y regenerar `aurora.types.ts` con `graphql:types`.
- Portar las plantillas del frontend de la CLI (codegen `.eta` + scaffolds init-only), espejo mecánico del port del consumidor.
- Probar el cierre de la ventana con una **E2E de integración** contra el backend real de F3 (stack completo, query de listado real).

**Non-Goals:**

- **Re-publicar `@aurorajs.dev/core-front`** — F4 no fuerza una release del npm externo (D1). El upstream opcional del vocabulario DSL es F5.
- **Tocar el backend / core-back** — su cutover se cerró en F3; el schema `AuroraQueryStatementInput` y el validador whitelist ya existen.
- **La reporting selection DSL** — es un contrato aparte (no el query DSL de listados); queda intacta (fuera de alcance).
- **Los componentes presentacionales / grid-select** — emiten estado, no construyen queries; no se tocan salvo el fixture de igualdad desnuda (solo verificación).
- **`provideAuthenticatedInitializer`** y demás preocupaciones del frontend ajenas a la construcción de queries.
- **Rediseñar el modelo de datos o el dominio** — F4 es una migración de formato de query 1:1; ninguna regla se deroga ni extiende.

## Decisions

### D1 — Vocabulario de operadores + tipos DSL LOCALES en `@aurora`, no release de `@aurorajs.dev/core-front`

El enum `Operator` (strings en corchetes) vive en el npm externo `@aurorajs.dev/core-front`, consumido vía `file:../../aurora-core-front/dist`. El DSL usa **claves de operador desnudas** (`iLike`, `eq`, `in`, …), incompatibles con el enum bracketed. Hay dos formas de dar al frontend un vocabulario tipado nuevo:

- **(Opción A) Publicar `AuroraQueryStatement` + el vocabulario DSL en `@aurorajs.dev/core-front`** (espejo de los tipos de dominio de core-back). **Descartada para F4**: (1) requiere una release del paquete externo, y el consumo `file:` cachea el `dist` de forma stale (gotcha conocido: `install`/`--force` es no-op sobre `file:`), así que el frontend no vería el tipo nuevo sin fricción de reinstalación; (2) **acoplaría la ventana de merge de F4 a un ciclo de publicación externo**, justo lo que F4 debe cerrar rápido para desbloquear `feat/drizzle-cutover`.
- **(Opción B — ELEGIDA) Tipos + vocabulario DSL locales en `@aurora`.** F4 introduce el vocabulario de operadores desnudos y los tipos `AuroraQueryStatement`/`where`/`order` en `@aurora` (el puerto/abstracción del frontend, HR-PORTS-001), junto a los builders que los producen. No hay release externa; la ventana de merge queda autocontenida en el repo del frontend + la CLI.

**Por qué B y no un shim:** no es un shim — es el hogar canónico del contrato de query **del lado frontend**, análogo a cómo core-back es dueño de los tipos de dominio del backend. El paquete externo `@aurorajs.dev/core-front` es un artefacto publicado; forzar su release para aterrizar F4 es la fricción cross-repo que el programa quiere evitar en la ventana de rotura. **F5** es un release major que ya toca los paquetes core (borra Sequelize de core-back): es el momento coordinado natural para upstream-ear el vocabulario DSL a core-front como tipo compartido, si la organización lo quiere. La import de `Operator` de core-front se retira de cada fichero **al portarlo**; la dependencia a core-front permanece (otros consumidores pueden usarla) — F4 solo deja de importar `Operator` para construir queries.

**Ubicación exacta** dentro de `@aurora` (barrel público, HR-BARRELS-002): la fija el implementador según coherencia con la data-layer existente (candidato natural: junto a `@aurora/modules/graphql` o un submódulo `query` bajo `@aurora`); el requisito es que sea barrel-exported y que `@aurora` no importe de `@app`.

### D2 — Traducción 1:1 del formato, semántica idéntica; los tres ejes del DSL

El port es **mecánico y 1:1**: cada builder produce el mismo predicado lógico, en la forma DSL. Los tres ejes (contrato de F1, D2):

- **`order`**: de `string[][]` (`[['name','ASC'],['rowId','DESC']]`) a `[{ field: 'name', dir: 'asc' }, { field: 'rowId', dir: 'desc' }]`. El DSL **acepta dot-path** en `field` (`'role.name'`) — el core-back enruta al core select builder con join cuando RQB v2 no puede ordenar por columna de relación (transparente). Desaparece la forma-array `['assoc','col',dir]` de `toSequelizeOrderEntry`. El fallback determinista (`rowId`) se preserva.
- **`where` — filtrar padres por hijo**: de la clave dólar-envuelta `$assoc.col$` (`toSequelizeWhereKey`) a **objetos de relación anidados** (`{ role: { name: { iLike: '%x%' } } }`) — filtro EXISTS del DSL. Los helpers de `nested-column.ts` se reemplazan por un helper que, dado `'role.name'`, emite el objeto anidado `{ role: { name: <cond> } }`.
- **`where` — operadores**: de claves en corchetes (`{ [Operator.iLike]: '%x%' }`, `{ [Operator.or]: [...] }`, `{ [Operator.and]: [...] }`) a **claves desnudas** (`{ iLike: '%x%' }`, `{ or: [...] }`, `{ and: [...] }`).
- **`relations` (dar forma a hijos)**: `get-relation-includes.ts` deja de producir árboles `include` Sequelize (`[{ association }]`) y produce el **nodo `relations`** del DSL (`{ role: true }`, recursivo para chains anidadas). La separación de F1 (dar-forma-a-hijos ≠ filtrar-padres) se respeta: cargar la relación es `relations`, filtrar por ella es la clave anidada en `where`.

`usePaginatedDataTable` compone `constraintWhere`+`userWhere` con `{ and: [...] }` desnudo; el nodo `include` que hoy pasa a `query`/`constraint` pasa a ser el nodo `relations` (o desaparece del `constraint`, según lo que el backend de F3 espere — el implementador lo fija contra el schema real). `usePivotMembership.unlink` usa `{ or: [...] }` desnudo. `useAsyncSearchList` hereda los builders portados sin cambio propio de lógica.

### D3 — Regeneración del contrato de wire: editar los 34 generados + graphql-codegen

Los 34 `*.graphql.ts` declaran `$query: QueryStatement` en su SDL `gql`. graphql-codegen valida cada operación contra el schema; con el schema de F3 (`AuroraQueryStatementInput`, sin `QueryStatement`) **la validación falla** hasta que los args se renombren. F4:

1. **Edita los 34 `*.graphql.ts`** (`@aurora-catalyst-generated`, editables — HR-CODEGEN-001) cambiando `QueryStatement`→`AuroraQueryStatementInput` en los args SDL. Es un reemplazo mecánico (búsqueda-y-sustitución acotada a `$query:`/`$constraint:` dentro de los `gql`).
2. **Regenera `aurora.types.ts`** con `pnpm --filter aurora-front graphql:types` (corre en `prebuild`/`prestart` de todos modos). El nuevo input SDL produce `AuroraQueryStatement` en TS; los `InputMaybe<QueryStatement>` pasan a `InputMaybe<AuroraQueryStatement>`.

**Coordinación con D1**: los tipos DSL locales de `@aurora` (D1) son los que los builders/composables usan al **construir**; `aurora.types.ts` es el tipo **generado del wire** que las operaciones consumen. El implementador concilia ambos (típicamente: los locales de `@aurora` son estructuralmente asignables al `AuroraQueryStatement` generado, igual que el `QueryStatement` legado toleraba la forma; si hay fricción de tipos, se estrecha en el punto de uso sin `as unknown as`).

### D4 — Espejo en la CLI: consumidor primero, plantillas como espejo mecánico (patrón F2/F3)

Igual que F2/F3, el port aterriza **primero en el consumidor** (frontend) y luego se **espeja en la CLI**:

- **Codegen `.eta`** (regeneran vía `catalyst generate`): `__module_name__.graphql.ts.eta` (arg SDL al nombre nuevo), `__module_name__.resolvers.ts.eta` + `__module_name__-list.component.ts.eta` (la firma de `buildSortOrder`/`buildSearchWhere`/`buildFilterWhere` cambia — el `.eta` emite la nueva forma), `__module_name__.columns.ts.eta` (comentarios que citan `toSequelizeWhereKey`/`$a.b$` → DSL), `__module_name__-detail.component.ts.eta` (`[Operator.in]`→`in`).
- **Scaffold init-only** (copias planas, no regeneran): `frontend/application/src/@aurora/components/data-table/lib/*` (los mismos builders portados) y `frontend/packages/**/data-access/*.graphql.ts` (arg SDL al nombre nuevo).

**Por qué ahora y no diferir:** el port del scaffold es idéntico al del consumidor (mismo formato de query sobre las mismas formas de código); hacerlo aquí evita drift entre lo que la CLI emite y lo que el consumidor corre, mientras el conocimiento está fresco (misma razón que F3-D5). El scaffold es código plano: se edita directamente; las `.eta` son codegen: se editan como plantilla. **TDD del lado CLI** aplica al `.eta` (test del template), no al output regenerable (HR-CODEGEN-001).

### D5 — Gates: `/security-review` OMITIDO con justificación honesta + `judgment-day` OBLIGATORIO

- **`/security-review` — evaluado y OMITIDO con justificación** (decisión honesta, no atajo): los query builders del frontend son **client-side**. La frontera de seguridad real es el **validador whitelist del DSL server-side** que F1 introdujo (default-deny sobre `where`/`relations`/`order`/agregación, D4 de F1): cualquier operador o forma desconocida que el frontend emita se **rechaza en el backend**. F4 no toca superficie de auth (ni guards, ni `o-auth`/`iam` handlers, ni secretos, ni endpoints públicos, ni uploads, ni queries raw — el DSL cierra precisamente la ruta raw). El port es una traducción de formato que produce árboles DSL más restringidos (sin escape hatches). Por tanto la gate de seguridad, surface-based, **no dispara**. Si durante la implementación aflora que un builder puede emitir una forma que evada el validador, se reevalúa y se corre `/security-review` sobre ese punto.
- **`judgment-day` (tier Complex, contexto fresco) — OBLIGATORIO**: revisión dual ciega → fix → re-judge, antes de merge. Debe juzgar **calidad de tests**: cada spec de builder/composable portado debe FALLAR si se rompe la forma DSL que cubre (un test que sigue pasando con la forma Sequelize vieja, o que asserta un formato laxo, es tautológico — ver D6).

### D6 — Estrategia de test y equivalente anti-teatro (el frontend no corre el validador del backend)

- **Runner**: `pnpm --filter aurora-front test` (vitest, vía `ng test`), scopeado al fichero/patrón bajo test — nunca la suite entera durante desarrollo. **TDD activo** (tier Complex) para los builders, la capa de composición y los usos hand-written: red → green → refactor, el test que falla primero, luego el port.
- **Equivalente anti-teatro**: el frontend **no puede** correr el validador whitelist del backend (vive en core-back). El equivalente de la prueba de contrato es **assertar la forma canónica exacta del DSL** que cada builder produce (igualdad estructural profunda contra el objeto esperado: claves desnudas, order `[{field,dir}]`, relación anidada), no solo "no lanza". Un spec que asserta `{ or: [...] }` con las claves exactas FALLA si el builder regresa a `[Operator.or]` o a `$assoc$`. Opcionalmente, un test de contrato a nivel de tipo (el objeto construido es asignable a `AuroraQueryStatement` de `aurora.types.ts`) ancla la forma al wire generado.
- **E2E de integración (la prueba definitiva de cierre de ventana)**: contra el **backend real de F3** — docker Postgres + boot del backend Drizzle + `pnpm --filter aurora-front build` + una query de listado real por el stack (login real + data-table listando por GraphQL). Es lo único que prueba que la ventana de rotura está cerrada de extremo a extremo.
- **Build**: `pnpm --filter aurora-front build` (`ng build`). `tsc --noEmit` es **no-op** en el frontend (tsconfig raíz `files:[]`+references → compila 0 ficheros; verde falso) — verificar siempre con `ng build`. El fallo de **budget inicial** del build de **prod** (~1.64MB > 1.50MB) es **preexistente y ajeno** a F4; se documenta, no se combate.

## Risks / Trade-offs

- **[La ventana de rotura del wire sigue abierta hasta que F4 aterrice completa]** → Mitigación: F4 es la última pieza antes de mergear; `feat/drizzle-cutover` (F3+F4) se mergea junta tras `judgment-day`; `main` sigue 100% Sequelize y funcional hasta entonces.
- **[Tipos DSL locales en `@aurora` divergen del contrato real del backend]** → Mitigación: `aurora.types.ts` regenerado (D3) es el tipo del wire real; el implementador reconcilia los locales con él (asignabilidad estructural, estrechado localizado sin `as unknown as`). La E2E de integración detecta cualquier divergencia observable.
- **[order dot-path por columna de relación to-one — `DrizzleRepositoryBase.relationJoins` no se deriva en ningún sitio de producción, así que cualquier `order: [{ field: 'user.name' }]` lanzaba el throw opaco `Unknown relation "user"...` — no una duplicación de padres por to-many]** → Corregido en F4 round1 (ITEM 1): `resolveRelationJoins()` deriva los joins de forma perezosa desde `db._.relations[queryKey].relations`, igual que `resolveRelationsContext()`; solo relaciones to-ONE resuelven a un join — una dot-path que nombre una relación to-MANY se rechaza con un error descriptivo que SÍ cita la limitación de duplicación de padres (F1), en vez de dejar pasar el throw opaco. Alcance amplio: cualquier columna de relación to-one marcada `sortable: true` en un data-table generado disparaba esto en el PRIMER click de cabecera — ~9 módulos afectados. Verificado con test unitario (reproducción exacta del throw de producción) + E2E contra el backend real de F3 (docker `drizzle-f3-pg`).
- **[graphql-codegen falla si algún `.graphql.ts` conserva `QueryStatement`]** → Mitigación: el paso D3.1 es un barrido de los 34 ficheros; el propio `graphql:types` (que corre en `prebuild`) falla ruidosamente si queda alguno, así que el fallo es detectable, no silencioso.
- **[Drift entre el port del consumidor y el espejo de la CLI]** → Mitigación: se portan en la misma fase (D4); un `catalyst new`/`generate` smoke opcional valida que el output emitido casa con el DSL.
- **[Fixture `grid-select` o composable con `where` de igualdad desnuda "ya portado"]** → Mitigación: la igualdad desnuda (`{ roleId: id }`) es idéntica en ambos formatos; se verifica que sigue casando, no se reescribe por reescribir (YAGNI, HR-MODES-001).

## Migration Plan

1. Trabajar sobre `feat/drizzle-cutover` (donde vive F3, con diffs presentes sin commitear por decisión del usuario).
2. Introducir el vocabulario de operadores DSL + los tipos locales en `@aurora` (D1).
3. Portar la librería builder con TDD (D2): specs primero a la forma DSL, luego los builders + `nested-column`/`column-helpers`/`get-relation-includes`.
4. Portar la capa de composición (`usePaginatedDataTable`, `usePivotMembership`, `useAsyncSearchList`) y los ~4 usos hand-written, con TDD.
5. Actualizar los 34 `*.graphql.ts` (arg SDL) y regenerar `aurora.types.ts` (D3).
6. Espejar el port en las plantillas de la CLI (D4): `.eta` de codegen + scaffolds init-only.
7. Build del frontend (`pnpm --filter aurora-front build`) + suite unit verde.
8. **E2E de integración** contra el backend real de F3 (docker Postgres + boot + build + query de listado real): la prueba de cierre de ventana (D6).
9. `judgment-day` (fresco) → fix → re-judge (D5).
10. **Smoke full-stack final** sobre `feat/drizzle-cutover`: backend Drizzle + frontend DSL, login real + listado de data-table vía docker → la ventana de rotura está CERRADA.
11. Mergear `feat/drizzle-cutover` (F3+F4 juntas). F3 nunca en solitario.

## Open Questions

- **Nodo `constraint` vs `relations` en `usePaginatedDataTable`**: hoy el composable pasa `include` tanto en `query` como en `constraint` (para que el total refleje el conteo filtrado). En el DSL, ¿el conteo filtrado se expresa con el mismo nodo `relations`, o el `constraint` del wire de F3 tiene otra forma? Se resuelve contra el schema real de F3 al tocar el punto; el default recomendado es reflejar la forma que `AuroraQueryStatementInput` declare para `constraint`.
- **Ubicación exacta de los tipos DSL dentro de `@aurora`** (D1): mecánico; lo fija el implementador por coherencia con la data-layer (`@aurora/modules/graphql` vs submódulo `query`), siempre barrel-exported y sin import inverso desde `@app`.
