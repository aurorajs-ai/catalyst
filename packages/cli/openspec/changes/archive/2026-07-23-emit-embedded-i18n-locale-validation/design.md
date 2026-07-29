## Context

Grounded contra el código real de tres repos (todos leídos para este diseño):

- **CLI (este repo)** — el partial `src/templates/codegen/partials/i18n-recompute.eta` ya emite, para `i18nStrategy: embedded` con campos `isI18n`, el recálculo de `<campo>_i18n_search_text` (concatenación) y `translated_locales` (unión) INLINE como expresiones JS puras, con guardas de no-destructividad (`i18nRecomputeGuarded`, `i18nRecomputeIncludeMap` — design D8 del change previo). Está incluido condicionalmente en los handlers `create`, `create-many`, `update-by-id`, `update-many`, `upsert`. **No emite ninguna validación de locales activos.** El helper `src/generator/domain/i18n-embedded.ts` (`buildI18nEmbeddedColumns`, `TRANSLATED_LOCALES_COLUMN`, `isEmbeddedI18n`) es la fuente única de nombres i18n y ya está expuesto en el template data (`it.i18nEmbedded`).
- **Consumidor (`aurora-catalyst`)** — el handler real `tools/custom-field-group` (create, create-many, update-by-id) inyecta un servicio hand-written `ToolsCustomFieldI18nService` (`@app/tools/shared/services`) y llama `assertActiveLocales(payload.labelI18n)` ANTES de persistir, más `computeSearchText`/`computeTranslatedLocales`. El update-by-id usa una guarda `hasLabelI18n = 'labelI18n' in payload && payload.labelI18n !== undefined` (explicit-`undefined` = ausente). El create-many valida UNA vez sobre `Object.assign({}, ...items.map(i => i.labelI18n ?? {}))` (unión) para no re-consultar el catálogo por elemento. El YAML de ese aggregate declara el contrato: *"Locale keys are validated against the active system-language list (coreLangs) by the create/update handler"*.
- **Servicio de referencia** — `tools-custom-field-i18n.service.ts`: `assertActiveLocales` inyecta `CoreGetLangsService` de `@aurorajs.dev/core-back`, filtra `langs.filter(l => l.isActive).map(l => l.iso6392)` a un `Set`, y rechaza (`BadRequestException`) toda clave del mapa fuera de ese set. `computeSearchText = Object.values(map).join(' ').trim()`, `computeTranslatedLocales = Object.keys(map)`, `resolveLabel` = fallback al primer locale disponible.
- **Counterpart (`@aurorajs.dev/core-back` v3.0.0)** — `CoreGetLangsService` EXISTE como port abstracto (`src/domain/services/core-get-langs.service.ts`: `abstract get<T>(): Promise<T[]>`), exportado por `src/domain/services/index.ts`. NO existe un tipo `Lang` con `isActive`/`iso6392` en core-back (el consumidor tipa `CoreLang` desde su `@api/graphql`). Los servicios de dominio de core-back son `@Injectable()` en `src/domain/services/`.

El input de diseño es el briefing `aurora-catalyst/openspec/changes/archive/2026-07-17-centralize-langs/briefings/aurora-catalyst-cli.md` (§6 forma del servicio, §10 open questions 1 y 4) y el change previo de este repo `add-i18n-embedded-codegen` (design D4, que dejó la ubicación del servicio como open question explícita).

## Goals / Non-Goals

**Goals:**

- Que todo handler de escritura embedded generado (create, create-many, update-by-id, update-many, upsert) VALIDE las claves de locale de cada campo `isI18n` contra la lista de idiomas activos ANTES de persistir.
- Resolver la open question deferida por `add-i18n-embedded-codegen` D4 (dónde vive el servicio generalizado de recálculo/validación) con una decisión explícita y justificada.
- Converger el handler emitido 1:1 con la forma probada del handler de referencia, de modo que el consumidor acepte los `.origin`, su suite siga verde, y regens posteriores sean diff-free.
- Preservar sin cambios las guardas de no-destructividad D8 y el contrato de naming/entrada del change previo.

**Non-Goals:**

- Estrategia `table` (companion) — su ruta ya resuelve el idioma vía `Content-Language`, no valida un mapa embedded.
- Variantes regionales (`ietf`, `pt-BR`) — la validación compara contra `iso6392`, status quo (briefing open question 2, fuera de alcance).
- Enforcement server-side del idioma base imborrable (open question 3) — es del delete/update de traducciones no-base, no de esta validación.
- Templates de frontend, y la migración manual de otros aggregates i18n.
- Rediseñar el flag `isActive` del catálogo (open question 4: se mantiene como fuente de validación).

## Decisions

### D1. La validación (y el recálculo) viven en un servicio de framework NUEVO en `@aurorajs.dev/core-back` — opción 2

**Decisión.** Se crea un servicio de framework en core-back (nombre recomendado `CoreI18nEmbeddedService`, alineado con el dominio `i18n-embedded`/`isEmbeddedI18n` del CLI), generalización fiel del `ToolsCustomFieldI18nService` de referencia: `assertActiveLocales(map, fieldName?)`, `computeSearchText(map)`, `computeTranslatedLocales(map)` y `resolveLabel(...)`. El segundo parámetro opcional `fieldName` nombra el campo en el mensaje de error cuando el aggregate tiene varios campos `isI18n` (un aggregate con N campos llama al método N veces; sin el nombre del campo el mensaje genérico "i18n map contains locale(s)..." no dice cuál falló). Los templates de handler embedded lo inyectan y enrutan por él TANTO la validación (`assertActiveLocales`) COMO las operaciones puras de recálculo. El contrato del servicio se entrega como `briefings/aurora-core-back.md` (ver D6), a implementar en un change hermano de core-back; los templates del CLI quedan gateados a ese release.

**Por qué opción 2 sobre las alternativas (analizadas las tres):**

- **Opción 1 — inline en el handler** (inyectar `CoreGetLangsService` crudo, emitir el bucle de validación inline). Pros: cero símbolo nuevo en core-back. Contras: duplica el cuerpo de `assertActiveLocales` (~8 líneas: fetch + filter `isActive` + Set + check + throw) en 5 arquetipos de handler × cada aggregate i18n del proyecto; produciría un handler que NO converge con la forma de referencia basada en servicio (recálculo inline + validación inline vs. un único colaborador i18n), rompiendo la coherencia del handler emitido.
- **Opción 2 — servicio de framework en core-back** (elegida). Pros: (a) elimina la duplicación de la lógica de validación y recálculo; (b) converge el handler emitido 1:1 con la referencia probada en producción (un único `i18nService` inyectado para validar Y recomputar); (c) **resuelve** la open question que `add-i18n-embedded-codegen` D4 dejó abierta ("dónde vive este servicio generalizado... open question"), en lugar de contradecirla; (d) cumple `centralize-langs` D5 al pie de la letra ("invocará un servicio de framework") y la predicción de la skill `catalyst-langs` ("a future framework service generalizes this exact shape"). Contras: lockstep cross-repo — mitigado por el patrón de briefing (D6), que es EXACTAMENTE cómo `centralize-langs` coordinó hacia este mismo repo.
- **Opción 3 — scaffold emitido en `@aurora/` de cada proyecto**. Pros: sin dep cross-repo. Contras: las mejoras del servicio nunca se propagan; forka la lógica por proyecto; reintroduce la deuda que el servicio de referencia hand-written ya representa.

**Compatibilidad con la preferencia del change previo.** `add-i18n-embedded-codegen` D4 escribió: *"preferencia: helper puro emitido, sin dependencia nueva de core-back salvo que ya exista"*. Esa preferencia estaba acotada al RECÁLCULO (que es puro y no necesitaba dependencia). La validación, ahora en alcance, FUERZA una dependencia sobre la fuente de idiomas activos — y esa fuente, `CoreGetLangsService`, **ya existe** ("salvo que ya exista"). El servicio nuevo es un envoltorio fino de framework sobre ese port existente, no una nueva superficie de datos. Por eso esta decisión EXTIENDE el change previo (resolviendo su open question) en vez de revisarlo.

### D2. El recálculo converge en el servicio, pero las guardas de no-destructividad se quedan en el template

La lógica pura de recálculo (`computeSearchText`, `computeTranslatedLocales`) se mueve al servicio para no dejar un split incoherente (validación por servicio + recálculo inline). PERO la ORQUESTACIÓN — qué campos recomputar, la guarda de presencia (`!== undefined`), el `includeMap` override del update-by-id (design D8 previo), la unión N-campos de `translated_locales` — **permanece a nivel de template** en `i18n-recompute.eta`. Esto es exactamente lo que hace el handler de referencia: la guarda `hasLabelI18n` vive en el handler, el compute puro se delega al servicio. El partial cambia mecánicamente de `Object.values(src.xI18n ?? {}).join(' ').trim()` a `this.i18nService.computeSearchText(src.xI18n)` y de la unión inline a `[...new Set([...this.i18nService.computeTranslatedLocales(f1), ...this.i18nService.computeTranslatedLocales(f2)])]`; las ramas `i18nRecomputeGuarded`/`i18nRecomputeIncludeMap` no cambian su semántica.

Alternativa descartada: empujar las guardas al servicio (`assertActiveLocales`/compute con conocimiento de "presencia en payload"). Rechazada: la no-destructividad depende de la forma del payload (diff parcial, includeMap), que es una preocupación del handler/template, no del servicio puro — mantenerla en el template preserva la separación probada por la referencia.

### D3. Emplazamiento y forma de la llamada de validación, por arquetipo de handler

- **create**: `await this.i18nService.assertActiveLocales(payload.<campo>I18n, '<campo>I18n')` por cada campo `isI18n`, antes de `createService.main`. (La referencia valida un campo; para N campos se llama N veces, cada una con su propio `fieldName` para que el mensaje de error identifique el campo.)
- **create-many**: UNA validación por campo sobre la unión de los mapas de todos los elementos — `assertActiveLocales(Object.assign({}, ...payload.map(item => item.<campo>I18n ?? {})), '<campo>I18n')` — antes del `payload.map(...)`, replicando la optimización de la referencia (una consulta al catálogo, no una por elemento). La granularidad del error no cambia (nombra el locale inválido, no el elemento; `fieldName` sigue nombrando el campo).
- **update-by-id / update-many**: la validación se enruta bajo la MISMA guarda de presencia que ya gobierna el recálculo. Sólo se valida el campo cuyo mapa viene presente en el payload (explicit-`undefined` = ausente; `null` = "limpiar el mapa" sí se valida — un mapa `null`/vacío no tiene claves que rechazar, así que pasa trivialmente). Esto preserva la no-destructividad D8: un update parcial que omite un campo i18n no dispara su validación ni su recálculo.
- **upsert**: valida desde el payload igual que create.

En todos los casos la validación PRECEDE a cualquier escritura (insert/update), de modo que un locale inválido aborta la operación completa antes de tocar la BD.

### D4. `assertActiveLocales` sobre un mapa `null`/`undefined` es no-op; `isActive` es la fuente

El servicio replica la semántica de la referencia: un mapa ausente (`null`/`undefined`) no tiene nada que validar (return temprano). La fuente de "locales válidos" es el conjunto de `iso6392` de las filas del catálogo con `isActive: true`, obtenidas vía `CoreGetLangsService.get()`. Esto resuelve la **open question 4** del briefing origen: con panel y gestión de traducciones gobernados por `environment.lang`, el rol residual de `isActive` es exactamente esta validación server-side de locales de datos. **No se rediseña el flag** (no se retira, no se cambia la fuente): se documenta como el estado de las cosas.

### D5. Tipado del lang en core-back sin depender del `@api/graphql` del consumidor

El servicio de referencia importa `CoreLang` desde `@api/graphql` (tipo generado del consumidor) — un servicio de core-back NO puede hacerlo. El servicio de framework define/reusa una forma estructural mínima local en core-back (p. ej. `interface CoreI18nLang { isActive: boolean; iso6392: string }`) y llama `this.coreGetLangsService.get<CoreI18nLang>()`. Detalle a resolver en el change counterpart; se explicita en el briefing.

### D6. El contrato del servicio se entrega como `briefings/aurora-core-back.md` (patrón D6 de centralize-langs)

Igual que `centralize-langs` entregó `briefings/aurora-catalyst-cli.md` como contrato autosuficiente hacia ESTE repo, este change entrega `briefings/aurora-core-back.md` hacia core-back: firma del servicio, semántica de cada método, la forma `CoreI18nLang`, el registro `@Injectable()` en `src/domain/services/` + export en el barrel `index.ts`, y la nota de que `CoreGetLangsService` es la dependencia (ya existente). Los templates del CLI se implementan asumiendo ese símbolo; el orden de release es core-back primero, CLI después (gating explícito en tasks).

### D7. Test-candado `i18n-dead-branches-removed.test.ts`

El regex del candado bloquea clases legacy Sequelize (`I18nModel|I18nRepository|AddI18nConstraintService|repositoryI18n|ByIdI18nService|I18nLangId`). El nuevo símbolo de servicio (`CoreI18nEmbeddedService`) NO colisiona con ese patrón (no contiene `I18nModel`/`I18nRepository`/etc.). Si al implementar el nombre final chocara con el regex, se acota el patrón sin perder su valor (seguir bloqueando las clases legacy). Verificar durante apply.

### D8. Estrategia de test (TDD, red→green)

Runner: `pnpm exec mocha "test/**/*.test.ts"`, acotable por fichero. Patrón render-and-assert sobre string emitido (como `drizzle-schema-template.test.ts`). Tests nuevos: (a) el handler create emitido para un schema `embedded` con campo `isI18n` inyecta el servicio y contiene `assertActiveLocales(...)` ANTES de `createService.main`; (b) create-many valida sobre la unión, una sola vez; (c) update-by-id valida bajo la guarda de presencia y preserva `includeMap`; (d) el recálculo delega en `computeSearchText`/`computeTranslatedLocales` del servicio; (e) un aggregate sin campos i18n no emite ninguna referencia al servicio ni a `assertActiveLocales`. Fixture: schema inline con `i18nStrategy: embedded` + uno y dos campos `isI18n` (para cubrir la unión N-campos).

## Risks / Trade-offs

- [Lockstep cross-repo: los templates emiten un símbolo que aún no existe en el core-back publicado] → El briefing (D6) fija el contrato y el orden de release (core-back primero). Las tasks marcan la dependencia explícitamente; el CLI no se libera hasta que el símbolo exista en `@aurorajs.dev/core-back`.
- [Regen NO diff-free si el consumidor conserva customizaciones no-i18n] → El handler update del consumidor tiene además una región `entityTypesOverride` (array atómico) ajena a i18n; esa región seguirá reconciliándose por `.origin` y NO es alcance de este change. "Diff-free" aplica a la emisión i18n; el criterio de aceptación se evalúa sobre la parte i18n del handler.
- [Mover el compute puro al servicio añade indirección para una operación trivial] → Aceptado: el valor no es abstraer el `join`, es (a) converger 1:1 con la referencia para lograr diff-free y (b) inyectar UN solo colaborador i18n en vez de `CoreGetLangsService` crudo + compute inline. La coherencia del handler emitido lo justifica.
- [El nombre `CoreI18nEmbeddedService` podría chocar con el regex del candado o con un símbolo existente] → Verificar en apply (D7); el patrón actual no lo captura y no hay símbolo homónimo en core-back.
- [`resolveLabel` es del lado de lectura, no lo invoca ningún handler de escritura] → El servicio lo incluye por fidelidad con la referencia (superficie completa), pero este change SÓLO cablea `assertActiveLocales`/`computeSearchText`/`computeTranslatedLocales` en los handlers emitidos; `resolveLabel` queda disponible para el consumo de lectura/display, fuera de esta emisión.
- [**RELEASE-BLOCKING, hallazgo de fresh-context review**: `CoreI18nEmbeddedService` se inyecta en cada handler embedded emitido, pero ningún módulo del grafo de dependencias generado lo registraba como provider — el scaffold `SharedModule` (`src/templates/backend/application/src/@aurora/shared.module.ts`, copiado UNA VEZ al inicializar un proyecto, nunca vía `.eta`/regen) solo registraba `CoreAddI18nConstraintService`/`CoreGetContentLanguageObjectService`/los dos ports de lang; `core-back` solo marca el servicio `@Injectable()` (no expone módulo propio); el `<bc>.module.ts` generado solo importa `SharedModule`. Sin fix, cualquier proyecto que regenerase un módulo embedded-i18n bootearía con `Nest can't resolve dependencies of ...Handler (..., CoreI18nEmbeddedService)`] → Corregido: `CoreI18nEmbeddedService` se añadió al import, a `providers` y a `exports` del scaffold `SharedModule`, mismo patrón que `CoreAddI18nConstraintService`. Como es un scaffold (no regenerable), los proyectos YA EXISTENTES no lo reciben en un `catalyst generate --force` — requieren el parche manual documentado en tasks.md 5.2 ANTES de regenerar cualquier aggregate embedded-i18n. Proyectos nuevos (`catalyst init`) lo reciben automáticamente desde este release.
- [Los handlers con N campos `isI18n` disparan N `await assertActiveLocales(...)` secuenciales, cada uno potencialmente consultando el catálogo de idiomas] → Aceptado sin cambios: el port `CoreGetLangsService` ya cachea a nivel de adaptador (clave `common/langs`), así que el coste real de N awaits secuenciales es N lecturas de caché, no N queries. No se introduce batching ni una nueva firma en el servicio de core-back por esta optimización marginal — mantiene la API mínima del briefing.

## Migration Plan

1. **core-back (change hermano, primero)**: implementar `CoreI18nEmbeddedService` según `briefings/aurora-core-back.md`; publicar `@aurorajs.dev/core-back`.
2. **CLI (este change)**: TDD del partial y de los handlers → delegar compute en el servicio + emitir `assertActiveLocales` por arquetipo (D3) → ajustar candado si procede (D7) → fixtures/tests end-to-end.
3. **Consumidor**: `catalyst generate back module --name=tools/custom-field-group --force`; aceptar los `.origin`; los handlers migran del `ToolsCustomFieldI18nService` hand-written al servicio de framework; suite custom-field verde (19 suites/130 tests); regens posteriores diff-free.

**Rollback**: la emisión de validación/servicio está gateada por `i18nStrategy === 'embedded' && hasI18nProperties`; sin campos `isI18n` el output no cambia. Revertir = restaurar el partial inline y quitar la inyección del servicio de los handlers (el símbolo de core-back queda inerte).

## Open Questions

- Nombre final del servicio en core-back (`CoreI18nEmbeddedService` recomendado) y forma exacta del tipo `CoreI18nLang` — a fijar en el change counterpart; el briefing recomienda ambos.
- Si `assertActiveLocales` debe cachear la lista de idiomas activos por request para evitar múltiples fetches cuando un aggregate tiene N campos i18n — optimización, no correctitud; se deja al criterio del change counterpart (create-many ya minimiza a una llamada por campo vía la unión).
