## Why

El ecosistema Aurora Catalyst necesita un registro centralizado de las aplicaciones **satélite** —
las apps que delegan su autenticación contra la aplicación central— y un punto único desde el que un
usuario autenticado pueda verlas y saltar a ellas. Hoy ese bounded context (`hub`) tiene su dominio
documentado (`blueprint/hub/CONTEXT.md`) y su esquema autorizado (`blueprint/hub/app.aurora.yaml`), pero no
existe ni el módulo `hub/app` ni el dashboard tipo *app launcher* que lo consume.

Este cambio es **H0 — Fundación del bounded context `hub` + dashboard**, el primero de una secuencia
de cuatro hitos. Establece la base mínima sobre la que se construyen los siguientes:

- **H0 (este cambio):** scaffold del módulo `hub/app` (CRUD estándar) + dashboard *app launcher*. Sin
  OAuth, sin favoritos.
- **H1 (posterior):** provisión del cliente OAuth en el registro (puerto cross-BC hacia `o-auth`;
  añade la relación one-to-one `applicationId`).
- **H2 (posterior):** favoritos por usuario.
- **H3 (posterior):** KPIs / usage analytics.

Acotar H0 a la fundación deja el límite de alcance claro: aquí solo se registra metadata de apps y se
muestran en un dashboard; la mecánica de SSO y la provisión OAuth llegan en H1.

## What Changes

- **Genera el módulo `hub/app` vía la CLI de catalyst** (`catalyst generate` — *CLI-first*). El
  esquema `blueprint/hub/app.aurora.yaml` ya está autorizado y NO se modifica en este cambio. La
  generación produce:
  - Backend `@api/hub` (controllers REST, resolvers GraphQL, DTOs) y `@app/hub` (handlers, services,
    repository, model Sequelize, GraphQL) para el CRUD estándar del agregado `HubApp`.
  - Frontend: módulo `hub/app` con vistas list + detail bajo el dominio `admin`.
  - Todos los archivos generados llevan la cabecera `@aurora-catalyst-generated` y se reconcilian vía
    `.origin` en futuras regeneraciones.
- **Registra el `HubModule` generado** en el `AppModule` del backend.
- **Cablea el módulo frontend** en las rutas del dominio `admin` (`routes.ts`), en la navegación del
  bounded context (`hub.navigation.ts`) y en el sidebar (entrada con el icono declarado en el YAML:
  `front.outlineIcon: mat_outline:apps` / `solidIcon: mat_solid:apps`).
- **Construye el dashboard del HUB** — un *app launcher*: una rejilla responsive de tarjetas de app,
  una por aplicación registrada (nombre, icono, color de acento, descripción y enlace a la `url` de
  la app), según el prototipo de referencia
  (https://avvale.github.io/aurora-catalyst-prototype/main/hub/dashboard). Esta es la parte
  legítimamente **hand-written** sobre los datos del listado generado de `HubApp`.
- **i18n** para las cadenas del nuevo módulo y del dashboard (scope `hub`, en `es` y `en`).

## Capabilities

### New Capabilities

- `hub-app-registry`: el módulo CRUD del agregado `HubApp` — alta, consulta y baja lógica del registro
  de aplicaciones satélite (metadata: `code`, `name`, `url`, `icon`, `color`, `sort`, `isActive`,
  `description`). Generado por la CLI a partir de `blueprint/hub/app.aurora.yaml`; cubre el listado y el
  detalle estándar. Sin provisión OAuth (H1), sin favoritos (H2).
- `hub-dashboard`: el dashboard *app launcher* — la vista hand-written que lee el listado de apps
  activas y las presenta como una rejilla de tarjetas enlazables. Incluye estados de carga, vacío y la
  navegación a la `url` de cada app.

### Modified Capabilities

<!-- Ninguna. No cambian los requisitos de capacidades existentes; este es el primer hito del BC hub. -->

## Business rules affected

None.

H0 es CRUD de registro puro más UI; no crea ni modifica invariantes de negocio. Las reglas del flujo
OAuth/SSO (unicidad de `code` como `client_id`, `applicationId` 1:1, gating de apps inactivas en el
Authorization Server) son competencia de H1, cuando se incorpore la provisión OAuth y la relación
cross-BC con `o-auth`. El único bounded context con reglas activas en el catálogo es `o-auth`
(`BR-OAUTH-AUTHCODE-*`), que este cambio NO toca. El catálogo del BC `hub` se inicializará vía
`/business-rules:promote` o `/business-rules:document` cuando H1 introduzca esos invariantes.

## Harness rules applicable

- **HR-CODEGEN-001** (`blocking`) — COMPLY. El módulo `hub/app` se produce con `catalyst generate`;
  los archivos generados se editan en su sitio y se reconcilian vía `.origin`. No se crea un módulo
  paralelo ni se trata la cabecera `@aurora-catalyst-generated` como una valla.
- **HR-MODULES-001** (`blocking`) — COMPLY. El `HubModule` generado se registra directamente en
  `AppModule`; no se crea un shadow module en `@api/`. El dashboard es UI de frontend, fuera del
  alcance de esta regla (que gobierna `backend/src/@api/**/*.module.ts`).
- **HR-MODES-001** (`informational`) — COMPLY. Solution mode: la CLI cubre el CRUD; solo se escribe a
  mano lo que la CLI no emite (el dashboard). No se proponen cambios al generador ni loops genéricos
  defensivos.
- **HR-BARRELS-001** (`informational`) — COMPLY. Los activos del módulo frontend se importan por
  barrel (`index.ts` del módulo / sub-barrel público), no por deep-path.

No aplican `HR-BRIDGES-001`, `HR-PORTS-001` ni `HR-ACL-001`: H0 no introduce dependencias cross-BC
(eso es H1), no invierte dependencias `@aurora ↔ app`, ni usa el doble cast `as unknown as`.

## Impact

- **Esquema (no se modifica):** `blueprint/hub/app.aurora.yaml`, `blueprint/hub/CONTEXT.md` — fuente de
  verdad de la generación; quedan intactos en este cambio.
- **Backend (generado por la CLI):** `backend/src/@api/hub/**` (controllers, resolvers, DTOs,
  `hub.module.ts`) y `backend/src/@app/hub/**` (handlers, services, repository, model, field-schema,
  GraphQL). Edición de `backend/src/app.module.ts` para importar `HubModule`. Regeneración de tipos
  GraphQL (`backend/src/@api/graphql.ts`).
- **Frontend (generado por la CLI):** módulo `frontend/src/app/domains/admin/apps/hub/**`
  (navigation, routes, icons providers, módulo `app` con `features/` + `data-access/` +
  `*.columns.ts`). Cableado en `frontend/src/app/domains/admin/routes.ts`, en el barrel de
  navegación y en `frontend/src/app/domains/admin/layout/sidebar/nav-main.ts` (icons providers del
  BC). Existe un BC placeholder `dashboard` previo; el dashboard del HUB vive en el BC `hub`, no se
  reaprovecha el placeholder.
- **Frontend (hand-written):** el componente del dashboard *app launcher* y la tarjeta de app, que
  consumen el listado de `HubApp` vía la capa de datos GraphQL (`@aurora/modules/graphql`).
- **i18n:** nuevos `frontend/public/i18n/hub/es.json` y `en.json` (scope `hub`); entradas de
  navegación en el scope `navigation`.
- **Tests:** TDD sobre la lógica hand-written del dashboard (componente launcher). El CRUD generado
  no se testea (output regenerable).
- **Dependencias / APIs:** nuevas operaciones GraphQL/REST del CRUD de `HubApp`
  (`hubPaginateApps`, `hubGetApps`, `hubFindAppById`, `hubCreateApp`, `hubDeleteAppById`, según
  `excludedOperations`). Sin nuevas dependencias de paquetes.
