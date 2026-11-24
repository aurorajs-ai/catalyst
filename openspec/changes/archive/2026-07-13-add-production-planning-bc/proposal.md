# Proposal — add-production-planning-bc

## Why

El BC `production-planning` (planificación de fabricación: campañas de producción, lotes, diario de eventos en planta, equipos, catálogos y un dashboard de operario en tiempo real) vive hoy solo en el repo legacy `aurora`. En `aurora-catalyst` existen únicamente los 10 esquemas (`blueprint/production-planning/`, sincronizados con el formato moderno) pero **cero código generado**, **cero código custom portado**, **cero frontend** y **cero catálogo de reglas**. El cliente necesita el BC operativo en catalyst; mientras ambos repos conviven crece el drift, y el diff ya revela pérdida de superficie de dominio real (campos y `additionalApis` que el código custom necesita, ver «What Changes»).

## What Changes

Este change migra el BC **completo en una sola entrega**: reconciliación de esquemas, 10 aggregates + 1 pivot generados (backend + frontend CRUD), la lógica custom (handlers de negocio), el gateway WebSocket del dashboard con push en tiempo real REAL, el frontend re-implementado en Spartan (planner + dashboard + diálogos/pipes/directiva), y el catálogo de 15 reglas de negocio importado.

- **Reconciliación quirúrgica de esquemas** (`blueprint/production-planning/`), con legacy como verdad de DOMINIO y el formato moderno de catalyst preservado (`widget`, `dateTime`, `rawSql`). Restaurar los 4 puntos de pérdida semántica detectados en el diff:
  - `production-order-position-event.aurora.yaml`: restaurar `accountId` (many-to-one a `IamAccount`, operario del evento, cross-BC a `iam`) e `issueTypeId` (many-to-one a `issue-type`, con su documentación de negocio); restaurar la sección `additionalApis` completa (`finish-production` mutation, `get-events-by-account` query).
  - `production-order-position.aurora.yaml`: restaurar el campo `events` (one-to-many a `production-order-position-event`); restaurar las `additionalApis` `get-processes` (query) y `close` (mutation), manteniendo `get-operator-accounts`; preservar la nota de dominio del snapshot jsonb `equipments` (shape TypeScript, no se resincroniza).
  - `production-order-header.aurora.yaml`: restaurar el campo `totalProcessedWeight` (int, peso producido en compactado/granulado) y `createBatch` en `excludedOperations`.
  - **Corrección de unidad `duration`/`totalDuration` = SEGUNDOS** en los 3 YAML (header, position, event): la descripción actual dice «minutos» pero el código es la verdad ejecutable (`Math.round((endAt-startAt)/1000)`). Se corrige la descripción, sin tocar tipo ni comportamiento.
- **Generación de 10 aggregates + 1 pivot** con `catalyst generate` (backend NestJS/Drizzle + frontend Angular list/detail): `production-center`, `room`, `product`, `process`, `issue-type`, `equipment`, `equipment-format`, `production-order-header`, `production-order-position`, `production-order-position-event`, y el pivot real `account-production-order-position`. Los `additionalApis` restaurados se generan como **scaffolds** que reciben después la lógica custom.
- **Lógica backend custom** portada a patrones catalyst (Drizzle, handlers, ports): `provision` (header, BR-PROD-HEADER-008), `finish-production` (event, flujo de 7 pasos con acumulación de pesos y gotcha de timezone), `close` (position, cascada a header), `get-processes` (position, cálculo de procesos disponibles), `get-operator-accounts` (position, lee key-value vía `tools` + filtra `IamAccount` por rol cross-BC vía `iam`), `get-events-by-account` (event, filtro por operario autenticado). Constantes de `shared/process.ts` + enum de key-value `PRODUCTION_PLANNING_OPERATOR_ROLE_ID`.
- **Gateway WebSocket `production-dashboard`** (namespace `/production-dashboard`, auth JWT RS256 manual en el handshake): primer gateway del repo. Requiere infraestructura nueva (`@nestjs/websockets` + `@nestjs/platform-socket.io` en backend, `socket.io-client` en frontend). Al conectar emite `positions:initial`; expone `notifyPositionChange`. **Se CABLEA el push en vivo de verdad** (suscripción a los eventos `created`/`updated` de `production-order-position` → `notifyPositionChange`): el legacy nunca lo cableó (bug heredado); se corrige como parte de la migración porque un dashboard de planta sin tiempo real sería un entregable roto.
- **Frontend re-implementado en Spartan/Tailwind** (NO copia del markup Fuse/Material del legacy, se captura el COMPORTAMIENTO): `planner` (CDK drag-and-drop de operarios sobre lotes), `production-dashboard` (drawers, lista de lotes, event-list con contador en vivo, formulario de evento «glove-friendly»), diálogos compartidos (`finish-event-flow`, `finish-event-dialog`, `weight-input-dialog`), pipes de dominio (`grams-to-kg`, `kilos-per-hour`, `seconds-to-hms`, `get-color-status`, `get-color-type-stop`), directiva `kilograms-input`, navegación + rutas + i18n (importado del legacy adaptado a scopes Transloco).
- **Seed del BC**: bounded context (UUID fijo), 11 `process` con IDs fijos (usados por las constantes de `shared/process.ts`), ~60 permisos, 1 key-value `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` con `value: null`.
- **Catálogo de reglas**: importar los 3 ficheros de `blueprint/production-planning/business-rules/` (15 reglas `BR-PROD-*`) verbatim + autoría de `blueprint/production-planning/CONTEXT.md` (no existe en legacy; se sintetiza del catálogo + exploración, patrón BPP) + regeneración del índice.
- **NO se porta** `equipment-production-order-position` (código muerto huérfano: sin YAML de origen en el historial git de legacy, sin rutas ni navegación que lo referencien).

Fuera de alcance: no se arregla la atomicidad de la acumulación read-modify-write de pesos en `finish-production` (TODO heredado, se porta tal cual y se documenta en el código); no se asignan permisos a roles (manual vía panel IAM, convención del proyecto).

## Capabilities

### New Capabilities

- `production-planning-modules`: reconciliación de esquemas (4 puntos de pérdida restaurados + unidad `duration` corregida), los 10 aggregates + pivot generados y operativos (backend + frontend CRUD), seed (bounded context + procesos + permisos + key-value), navegación, i18n, y el catálogo de reglas + CONTEXT importados. Excluye explícitamente `equipment-production-order-position`.
- `production-planning-production-flows`: la lógica backend custom sobre los scaffolds generados — `provision`, `finish-production`, `close`, `get-processes`, `get-operator-accounts`, `get-events-by-account` — con acumulación de pesos, cascadas de estado, resolución server-side y cross-BC a `iam`/`tools` vía ports en `@bridges/`.
- `production-planning-realtime-dashboard`: el gateway WebSocket `production-dashboard` (namespace dedicado, auth JWT en handshake, `positions:initial`), la infraestructura socket.io nueva (backend + frontend), y el cableado REAL del push en vivo suscribiendo a los eventos de dominio de `production-order-position`.
- `production-planning-operator-frontend`: las vistas de operario re-implementadas en Spartan/Tailwind — `planner` (drag-and-drop CDK) y `production-dashboard` (drawers, event-list en vivo, formulario glove-friendly) — más los diálogos compartidos, pipes de dominio y la directiva `kilograms-input`.

### Modified Capabilities

None (el BC no tiene specs previos en catalyst; todo es capability nueva).

## Business rules affected

No hay reglas existentes en el catálogo de catalyst para `production-planning` (verificado en `blueprint/business-rules-index.json`: cero entradas `BR-PROD-*`); ninguna regla de otros BCs se contradice.

### Nuevas (importadas verbatim del catálogo legacy, identificadores preservados)

Se importan los 3 ficheros completos con sus 15 reglas formales, sin pasar por `/business-rules:promote` (no son reglas nuevas de este change: son catálogo migrado, redactadas y activas en legacy). Tras copiar se regenera el índice (`pnpm br:generate`).

- `blueprint/production-planning/business-rules/production-order-header.md` — BR-PROD-HEADER-001..008 (cascada IN_PROGRESS al crear evento, revert cascade al borrar evento, `startDate`/`endDate` del header, cascada ON_HOLD/DONE, aprovisionamiento con reapertura BR-PROD-HEADER-008).
- `blueprint/production-planning/business-rules/production-order-position.md` — BR-PROD-POSITION-001..006 (cascada de estado del position, acumulación de pesos initial/processed, cierre manual, procesos disponibles BR-PROD-POSITION-006 sucesora de la derogada BR-PROD-POSITION-002).
- `blueprint/production-planning/business-rules/production-order-position-event.md` — BR-PROD-EVENT-001 (si `typeStop=ISSUE` exige `issueTypeId` o `observations` no vacío).

Nota: los `paths:` del frontmatter se adaptan a la estructura catalyst (`@app`/`@api` mantienen el mismo layout; el frontend legacy `modules/admin/apps/production-planning/**` → `frontend/src/app/domains/production-planning/**`). Las secciones `### Implementa` que citen rutas se ajustan al código portado durante el apply. `CONTEXT.md` no existe en legacy: se autora sintetizando dominio + reglas (patrón BPP), no se importa.

## Harness rules applicable

Este change SÍ escribe código a mano (handlers custom, gateway WS, wiring cross-BC, frontend), a diferencia del precedente BPP que fue solo generación. Las HR gobiernan activamente:

- **HR-CODEGEN-001** (blocking) — COMPLY: los 10 módulos + pivot nacen de `catalyst generate`; la lógica custom se añade EDITANDO los scaffolds generados de los `additionalApis` en sitio (`.origin` reconcilia), nunca en módulos sombra.
- **HR-FLOWS-001** (blocking) — COMPLY: los flujos custom cuya superficie declara el YAML (`finish-production`, `close`, `get-processes`, `get-operator-accounts`, `get-events-by-account`) son scaffolds del generador (territorio HR-CODEGEN). El gateway `production-dashboard` NO tiene YAML de aggregate: se estructura con la convención Catalyst (subcarpetas `controllers`/`resolvers`/`gateways`, no ficheros planos) y se registra por **barrel-and-spread** en el `production-planning.module.ts` generado, NUNCA con un `<flow>.module.ts` propio.
- **HR-MODULES-001** (blocking) — COMPLY: el wiring es el emitido por el generador, editado en sitio; el gateway y los sub-handlers custom se registran en el módulo del BC; sin módulos paralelos.
- **HR-BRIDGES-001** (blocking) — COMPLY: toda dependencia cross-BC va bajo `@bridges/`, nunca `@app/<bc>`→`@app/<otro-bc>`. `get-operator-accounts` (query a `IamAccount` por rol) y el push del dashboard (lectura de positions con `accounts` de `iam`) consumen `iam` vía un port en `@bridges/iam/`; el key-value de `tools` reutiliza los ports ya existentes en `@bridges/tools/key-value/` (config + seeder, establecidos por BPP).
- **HR-PORTS-001** (blocking) — COMPLY: cuando código framework necesite algo BC-coupled (validación JWT del socket, suscripción a eventos de dominio para el push), se resuelve con port en `@aurora` + adapter en app; se evalúa primero si `@aurora/modules/authentication` ya expone un verificador de token RS256 reutilizable antes de repetir el patrón manual del legacy.
- **HR-ACL-001** (blocking, content-blocked) — COMPLY: sin `as unknown as`. El handler `get-processes` define un tipo local `PositionEquipmentSnapshot` (mirror del jsonb): se resuelve con el tipo canónico de `@api/graphql` + narrowing puntual con assertion local validada, no con doble cast.
- **HR-BARRELS-002** (blocking) / **HR-BARRELS-001** (informational) — COMPLY: assets importados vía barrel del módulo o sub-barrel público; sin imports profundos manuales nuevos salvo los inevitables por ciclos (patrón documentado, import a hoja).
- **HR-MODGRAPH-001** (blocking) — no gobierna: no se toca `@aurora/modules/authentication/authentication.module.ts` (módulo hoja); si el port de verificación JWT del socket aterriza en authentication, se respeta su condición de hoja.
- **HR-MODES-001** (informational) — COMPLY: sesión en Solution mode. Instalar `@nestjs/websockets`/`platform-socket.io`/`socket.io-client` es consumo de infraestructura NestJS/Angular estándar (primer gateway del repo), NO un cambio al generador catalyst; si se detectara que el patrón del gateway debe generalizarse al generador, se cambiaría a Framework mode.

Puntos de vigilancia para apply: (a) cómo materializa el generador la relación cross-BC `accountId`/pivot `account-production-order-position` hacia `iam` (baseline del generador en field-schemas; una violación NUEVA de HR-BRIDGES-001 en código a mano se escala, no se silencia); (b) el gateway WS es superficie nueva sin precedente en el repo — su estructura y auth se validan contra HR-FLOWS-001/HR-PORTS-001 antes de darlo por bueno.

## Impact

- **`blueprint/production-planning/`**: 3 YAML editados (`production-order-header`, `production-order-position`, `production-order-position-event`), corrección de unidad en 3 (los mismos + header), 3 ficheros de business-rules importados, 1 `CONTEXT.md` autorado, índice `blueprint/business-rules-index.json` regenerado.
- **Backend**: nuevo árbol generado `backend/src/@app/production-planning/` + `@api/production-planning/` (10 aggregates + pivot); lógica custom en los handlers de los `additionalApis`; nuevo gateway `production-dashboard`; port(s) cross-BC en `@bridges/iam/` (nuevo) y reutilización de `@bridges/tools/key-value/`; enum de key-value + constantes `shared/`; seed de permisos/procesos/key-value; registro en el módulo raíz/seeder y en `@config/drizzle/aurora-drizzle-schema.ts`.
- **Frontend**: nuevo árbol generado bajo `frontend/src/app/domains/production-planning/` (list+detail de los aggregates + pivot); re-implementación manual de `planner` y `production-dashboard` con `@aurora/components`/Spartan; diálogos, pipes, directiva y servicio socket; rutas, navegación, i18n (en/es).
- **Base de datos**: tablas nuevas de los 11 aggregates + pivot vía migración drizzle estándar; key-value sembrado con `value: null`.
- **Dependencias nuevas**: `@nestjs/websockets` + `@nestjs/platform-socket.io` (backend), `socket.io-client` (frontend) — primer gateway WebSocket del repo.
- **Superficie de seguridad TOCADA**: el gateway valida JWT RS256 en el handshake (crypto/token handling), lee `OAUTH_PUBLIC_KEY_PATH` (config sensible) y expone un transporte socket nuevo → este change materializa el gate `/security-review` como tarea (contexto fresco) antes de la verificación de tier.
- **Sin breaking changes** en BCs existentes ni en `@aurora` (todo es superficie nueva; `iam`/`tools` solo se consumen vía ports).
