# Design — add-production-planning-bc

## Context

El BC `production-planning` existe completo en el repo legacy `aurora` (código generado por el CLI legacy + customizaciones a mano en Sequelize/Fuse/Material) y en `aurora-catalyst` solo como 10 esquemas (`blueprint/production-planning/`, formato moderno, sin código generado). La exploración de esta sesión (`explore-production-planning.md`) inventarió: 10 aggregates + 1 pivot CRUD regenerables; 6 flujos backend custom (provision, finish-production, close, get-processes, get-operator-accounts, get-events-by-account); un gateway WebSocket de dashboard (infra nueva para el repo); un frontend de operario (planner + dashboard + diálogos/pipes/directiva) a re-implementar en Spartan; un seed con procesos de IDs fijos y 1 key-value; 15 reglas de negocio; y código muerto no portable (`equipment-production-order-position`).

Restricciones: Solution mode (consumir el CLI, no cambiarlo); catalyst usa Drizzle / standalone-Angular / `domains` — el código legacy (Sequelize, `modules/admin/apps`, Fuse/Material) NO se copia, se regenera o se re-implementa capturando el comportamiento. La instrucción de la misión es **un solo change OpenSpec para todo** (el precedente BPP partió un alcance comparable en 3 changes; aquí se respeta la entrega única y se secciona el trabajo en bloques dentro de `tasks.md`).

Precedente directo: `openspec/changes/archive/2026-07-07-add-business-partner-portal-bc/` (mismo escenario de YAMLs modernizados con drift semántico + BC completo). Sus decisiones D1 (conciliación quirúrgica), D3 (generación por orden de dependencia + gotchas del CLI), D5 (key-values como única pieza hand-written exenta de TDD), D8 (import verbatim de business rules) son aplicables. La diferencia de altura: BPP fue **solo generación** (tier Medium, `/code-review`); este change añade **lógica custom + gateway WS + cross-BC + frontend manual** → tier **Complex** (TDD activo, `judgment-day`, `/security-review`).

## Goals / Non-Goals

**Goals:**

- Esquemas conciliados con legacy como verdad de dominio, en formato catalyst (4 puntos de pérdida restaurados + unidad `duration` corregida a segundos).
- 10 aggregates + pivot generados y operativos (build verde, seeds idempotentes, navegación e i18n).
- Lógica backend custom portada a patrones catalyst (Drizzle handlers, ports cross-BC en `@bridges/`), con TDD para todo lo hand-written.
- Gateway WebSocket operativo con auth en el handshake y **push en vivo realmente cableado** (fix del bug heredado).
- Frontend de operario re-implementado en Spartan (planner + dashboard + diálogos/pipes/directiva), no copia de Fuse.
- Catálogo de 15 reglas + CONTEXT importados/autorados.

**Non-Goals:**

- Portar `equipment-production-order-position` (código muerto huérfano, D4-explore).
- Arreglar la no-atomicidad del read-modify-write de pesos en `finish-production` (TODO heredado: se porta documentado, no se resuelve).
- Asignar permisos a roles (manual vía panel IAM, convención del proyecto).
- Portar código legacy literal (Sequelize / Fuse / Material / `modules/admin/apps`).
- Generalizar el patrón del gateway WS al generador catalyst (sería Framework mode; fuera de alcance salvo que el apply lo exija).

## Decisions

### D1 — Conciliación quirúrgica de esquemas, no copia total (precedente BPP D1)

Los YAML de catalyst ya están modernizados (`widget`, `dateTime`, `rawSql`); copiar los de legacy encima desharía esa modernización. Se aplican ediciones puntuales sobre el YAML de catalyst: restaurar `accountId`+`issueTypeId` en `production-order-position-event`, `events` en `production-order-position`, `totalProcessedWeight`+`createBatch`(excludedOperations) en `production-order-header`, las 5 `additionalApis`, y la nota de dominio del snapshot `equipments`. Legacy es la fuente para el CONTENIDO de dominio de cada bloque restaurado. Alternativa descartada: copiar legacy y re-modernizar — más trabajo y riesgo de regresión de formato.

### D2 — Unidad `duration`/`totalDuration` = segundos (el código es la verdad)

La descripción de catalyst dice «minutos»; `finish-production.handler.ts` calcula `Math.round((endAt-startAt)/1000)` y el frontend hace `Math.floor(totalDuration/3600)` para horas: son segundos sin ambigüedad. Se corrige la descripción en los 3 YAML sin tocar el tipo `int` ni el comportamiento. Es una corrección de documentación, no un cambio de contrato.

### D3 — Generación por orden de dependencia con auditoría de seed (precedente BPP D3)

`catalyst generate` por módulo en orden de dependencia: catálogos sin FK primero (`production-center`, `room`, `product`, `process`, `issue-type`) → `equipment` → `equipment-format` → `production-order-header` → `production-order-position` (+ pivot `account-production-order-position`) → `production-order-position-event`. Gotchas conocidos (memoria del proyecto): regeneración sin `--force` es no-op silencioso; el seed puede colapsar permisos (auditar el emitido de cada módulo antes de ejecutar); `roleIds: []` a propósito; `.default(0)` numérico en columnas `numeric()` drizzle rompe el tipo string (corregir a `.default('0')` sobre el generado si aparece); el generador no siembra claves i18n de columnas de relación FK (añadir a mano). El detalle operativo se resuelve en apply con `catalyst-cli`.

### D4 — Lógica custom sobre scaffolds generados, TDD activo

Los 6 flujos custom aterrizan EDITANDO los handlers scaffolded de los `additionalApis` en sitio (HR-CODEGEN-001, `.origin` reconcilia), nunca en módulos sombra. Todo lo hand-written lleva TDD (red→green→refactor): test que falla primero, runner scoped `pnpm --filter aurora-back test`. Gotcha catalyst (skill `catalyst-backend-testing`): los decoradores `@ApplySchema`/`@Format`/`@Sanitize`/`@EmitEvent` se ejecutan dentro de `TestingModule`; los tests fakean `HandlerMeta` (timezone + auditing) y mockean `EventEmitter2`. Las clases `@Auth`-decoradas no se unit-testean directamente (limitación ESM de ts-jest): se testea el handler directo y el guard por code-review + e2e. Se replica el patrón e2e del legacy (`production-order-position-event.e2e-spec.ts`, guard `BadRequestException→400`) en `backend/test/acceptance/production-planning/`.

### D5 — Cross-BC a iam y tools vía ports en @bridges (HR-BRIDGES-001)

`get-operator-accounts` (query a `IamAccount` por rol) y el push del dashboard (lectura de positions con `accounts` de `iam`) NO importan `@app/iam`: consumen `iam` a través de un port nuevo en `@bridges/iam/` + adapter en app. El key-value de `tools` reutiliza los ports ya existentes en `@bridges/tools/key-value/` (config runtime + seeder, establecidos por BPP). Punto de vigilancia: cómo materializa el generador la relación `accountId`/pivot hacia `iam` en los field-schemas — es el baseline del generador (presente en todos los BCs, no gobierna código a mano); una violación NUEVA en código escrito a mano se escala, no se silencia. El enum de key-value `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` + las constantes de `shared/process.ts` (IDs fijos de proceso) son constantes sin lógica: exención objetiva de TDD (D5 de BPP), verificadas por build + seed idempotente.

### D6 — Gateway WebSocket: infra nueva, auth por port, estructura Catalyst (HR-FLOWS-001 / HR-PORTS-001)

Primer gateway del repo. Se instalan `@nestjs/websockets` + `@nestjs/platform-socket.io` (backend) y `socket.io-client` (frontend). El gateway `production-dashboard`:
- se estructura con la convención Catalyst (subcarpetas `gateways/`, sin `<flow>.module.ts`) y se registra por barrel-and-spread en el `production-planning.module.ts` generado (HR-FLOWS-001);
- valida el JWT RS256 en `handleConnection`. Antes de repetir el patrón manual del legacy (leer `OAUTH_PUBLIC_KEY_PATH` del filesystem), se evalúa si `@aurora/modules/authentication` ya expone un verificador RS256 reutilizable; si no, se crea un port en `@aurora` + adapter en app (HR-PORTS-001), respetando que `authentication.module.ts` es hoja (HR-MODGRAPH-001);
- CORS del socket: el legacy usa `origin: '*'`. En catalyst se restringe al origen de la app (o config vía key-value) — decisión a validar en `/security-review`.

Alternativa descartada: exponer el dashboard por polling HTTP en vez de WS — pierde el tiempo real que es el propósito del BC y no reduce trabajo (el legacy ya es socket).

### D7 — Cablear el push en vivo de verdad (fix del bug heredado, decisión-explore 3)

El legacy nunca invoca `notifyPositionChange` desde ningún event-handler → el "tiempo real" es solo el snapshot inicial. Se cablea de verdad: un suscriptor a los eventos de dominio `created`/`updated` de `production-order-position` que llama a `notifyPositionChange(accountIds)` con los operarios afectados, re-emitiendo `positions:refresh`. Se resuelve sin acoplar el dominio al gateway (suscripción a eventos CQRS / port). Se documenta en el proposal como fix incluido, no como deuda heredada silenciosa: un dashboard de planta cuyo tiempo real es letra muerta sería un entregable roto.

### D8 — Frontend re-implementado, no copiado (Spartan/Tailwind/CDK)

El markup legacy (Fuse `mat-drawer`, `MatIcon` heroicons, `FuseMediaWatcherService`, `FuseConfirmationService`) NO se traslada; se captura el comportamiento con `@aurora/components`/Spartan (skills `catalyst-component-catalog`, `catalyst-widget-creator`, `spartan`, `catalyst-form-composer-auditor`). Piezas reutilizables literales: Angular CDK drag-drop (independiente de Material). Piezas a inventariar antes de reimplementar: chip de estado (`<au-chip>` existe), data-table para la lista de lotes, `hlm-dialog` para los diálogos, y si `@aurora/components` ya tiene progreso circular / contador en vivo (si no, se implementan). El grid de operarios y el contador `setInterval` de un único timer se portan como lógica, no como markup. i18n del legacy (en/es) se importa adaptando a scopes Transloco (gotcha `keepCasing` para BCs con guion — aquí `production-planning` no tiene guion problemático en el alias, pero se verifica).

### D9 — Business rules: import verbatim + CONTEXT autorado (precedente BPP D8)

Los 3 ficheros de `business-rules/` se copian verbatim (15 reglas, identificadores preservados), se adaptan solo los `paths:` del frontmatter a catalyst, y se regenera el índice (`pnpm br:generate`). NO se usa `/business-rules:promote` (no son reglas nuevas de este change, son catálogo migrado). Desviación deliberada de la guía de tasks del config, registrada aquí. `CONTEXT.md` no existe en legacy: se autora sintetizando dominio + reglas (patrón BPP, marcando aspiracional lo no implementado si aplica). Las secciones `### Implementa` que citen rutas se ajustan al código portado durante el apply para no romper `br:validate`.

### D10 — Verificación: tier Complex (judgment-day + /security-review)

Este change escribe lógica custom, un gateway con auth, wiring cross-BC y frontend manual: **Complex**. Gates tras la implementación, en contexto fresco: (1) `/security-review` sobre el diff (superficie de seguridad TOCADA: JWT del socket, `OAUTH_PUBLIC_KEY_PATH`, transporte nuevo, CORS) — se corrigen hallazgos confirmados ANTES del gate de tier; (2) `judgment-day` (dual review) sobre el diff completo, juzgando también la CALIDAD de los tests TDD (¿falla el test si rompo la lógica que cubre?). Runners: backend `pnpm --filter aurora-back test`; frontend `pnpm --filter aurora-front build` (el `tsc --noEmit` del front es no-op, memoria del proyecto).

## Risks / Trade-offs

- [El generador materializa la relación cross-BC `accountId`/pivot hacia `iam` violando HR-BRIDGES-001 o con el drift one-to-one] → D5: el import en field-schemas es baseline del generador (no gobierna código a mano); una violación nueva en código hand-written se escala; el drift one-to-one del frontend se revisa (memoria `project_codegen_one_to_one_drift`, verificado ya no reproducible en o-auth, pero se comprueba).
- [El gateway WS es superficie nueva sin precedente: auth mal resuelta, CORS abierto, token no verificado] → D6 + D10: auth por port reutilizable, CORS restringido, `/security-review` obligatorio antes de cerrar.
- [Acumulación read-modify-write de pesos no atómica pierde kilos con eventos paralelos] → Non-Goal explícito: se porta el TODO documentado en el código; arreglarlo es otro change.
- [Gotcha de timezone en `endAt` (sin `Z`, VO reinterpreta la timezone)] → se porta la lógica exacta del legacy y se cubre con test; documentado en D4 y en el código.
- [Seeds regenerables con `row_id` recurrente o permisos colapsados; procesos con IDs fijos que las constantes referencian] → auditoría del seed por módulo antes de ejecutar (D3); los 11 procesos con IDs fijos se siembran deterministas y se verifican contra `shared/process.ts`.
- [El build prod del frontend ya falla por presupuesto del bundle inicial (preexistente, ~1.6MB > 1.5MB)] → no confundir con regresión; se verifica con build dev/test y se compara con el estado previo.
- [`br:validate` exit 2 por `### Implementa` con rutas que aún no existen al importar las reglas] → se ajustan las rutas al código portado durante el apply (D9); se importan al final, tras generar los módulos.
- [Change grande para una sola sesión de `/opsx:apply`] → `tasks.md` seccionado por bloques (schemas → backend CRUD → backend custom+ports → gateway WS → frontend CRUD → frontend operario → seeds/reglas → verificación), permitiendo apply incremental sin dividir en changes.

## Migration Plan

1. Conciliar esquemas (D1, D2) y validar contra el JSON schema de aurora.
2. Generar los 10 aggregates + pivot backend en orden de dependencia (D3), auditando seed y relación cross-BC (D5).
3. Portar la lógica custom sobre los scaffolds con TDD (D4); crear/consumir ports en `@bridges/iam` y `@bridges/tools/key-value` (D5).
4. Instalar infra WS, implementar el gateway con auth por port y estructura Catalyst (D6), y cablear el push real (D7).
5. Generar los módulos frontend; re-implementar planner + dashboard + diálogos/pipes/directiva en Spartan (D8); curar navegación e i18n.
6. Importar business rules + autorar CONTEXT + `pnpm br:generate` (D9).
7. Seed en local (idempotente); smoke de listados, planner y dashboard.
8. `/security-review` (superficie tocada) + `judgment-day` en contexto fresco (D10); corregir hallazgos confirmados.

Rollback: el change añade superficie nueva (árboles nuevos + ediciones de esquema + ports nuevos + deps nuevas); revertir = revertir el commit + `pnpm install` (las tablas creadas en local se descartan con el reset de BD de desarrollo).

## Open Questions

- **Verificador JWT reutilizable para el socket**: ¿`@aurora/modules/authentication` ya expone un verificador RS256 consumible por el gateway, o hay que crear el port desde cero? Se resuelve inspeccionando `authentication` en apply (D6); default: port nuevo en `@aurora` + adapter si no existe uno reutilizable.
- **Progreso circular / contador en vivo en `@aurora/components`**: ¿existe ya un widget de progreso circular (equivalente a `<au-progress-arc>` del legacy) y un contador en vivo, o se implementan? Se inventaría con `catalyst-component-catalog` en la fase de frontend (D8); default: implementar en el BC si no existen, evaluando extracción a `@aurora` solo si se justifica.
- **CORS del socket**: el legacy usa `origin: '*'`. Default catalyst: restringir al origen de la app (o config vía key-value); se valida en `/security-review` (D6, D10).
