## Why

Aurora Catalyst no tiene forma de **explorar datos agregados**. Hoy cada listado
es CRUD plano (paginate + detalle); no existe ninguna pieza que responda
preguntas de negocio del tipo "ventas por región y mes" o "horas por proyecto y
empleado" — agregaciones GROUP BY con dimensiones de texto y medidas numéricas.

El usuario de negocio necesita **consultar reportes pre-construidos**, no
componerlos: abrir un reporte, filtrarlo, ordenarlo y exportarlo. Construir esto
ad hoc por cada reporte (un resolver + una query SQL a mano por caso) no escala y
repite infraestructura: paginación, scoping de tenant, formateo, control de
tamaño de resultado, columnas dinámicas. La plataforma necesita el motor genérico
una sola vez y que cada reporte cueste ~configuración, no ~código.

Hay además un riesgo de aislamiento de datos que un motor genérico debe resolver
de raíz: una query de agregación cruda **debe** filtrar siempre por los tenants a
los que la cuenta autenticada tiene acceso (`account.dTenants`), igual que hoy
hace el patrón legacy `@TenantConstraint`. Si el scoping de tenant queda a cargo
de cada reporte, una omisión filtra datos de otros tenants.

**Éxito** = un usuario con permiso abre el catálogo de reportes, selecciona uno,
ve sus columnas (dimensiones + medidas) y filas agregadas correctamente scopeadas
a sus tenants, lo ordena/pagina/exporta; y un desarrollador da de alta un reporte
nuevo declarando un "cubo" (definición + whitelist de dimensiones/medidas) sin
tocar el motor ni el visor.

## What Changes

Se introduce un **subsistema de reportes** completo, en tres capacidades nuevas y
un bounded context nuevo (`reporting`). Diseño cerrado en el explore
(`architecture/reporting-subsystem`, `architecture/tenant-scoping-mechanism`).

- **Motor de agregación declarativo (backend, en `@aurora`)**. Dos conceptos:
  - **CUBO** (definición en código): nombre/`key`, whitelist de dimensiones y
    medidas permitidas con su cardinalidad/cardinalidad agregada, la columna de
    tenant **por cada tabla/join** (para scoping correcto en agregaciones
    multi-JOIN, no solo la tabla de hechos), y un flag `resultMode:
    'client' | 'server'` (default `client`). Los cubos se **registran por
    inversión de dependencias** (idiom `provideReport` / token `AURORA_REPORT`,
    calcado de `AURORA_WIDGET`), nunca por import directo `@app → @app`.
  - **INSTANCIA** (selección): un `jsonb` con la selección concreta de dimensiones,
    medidas, filtros y orden, validada contra la whitelist del cubo.
  - Un **único contrato `executeReport(key, { params, pagination?, sort?,
    filters? })`** construye el SQL del GROUP BY del cubo con un builder Sequelize
    (POJO + raw) y resuelve la cola según `resultMode`:
    - `client`: una sola pasada con **cap de filas** (límite duro, p. ej. 50.000);
      el frontend usa el modo "datos estáticos" de la data-table.
    - `server`: paginación real en servidor — `COUNT` de grupos sobre la subquery
      del GROUP BY, `ORDER` estable con desempate, traducción
      `SortingState`/`ColumnFilter` → params, y filtro **dimensión → `WHERE`** vs
      **medida → `HAVING`**.
- **Scoping de tenant a nivel de aplicación** (réplica de la *lógica* de
  `@TenantConstraint`, no RLS). El builder **siempre** añade el predicado de
  tenant desde `account.dTenants` (columna escalar → `IN`; columna array →
  `overlap` `&&`), para cada tabla declarada por el cubo. El **control point** es
  el endpoint genérico `executeReport` (un decorador que lee la cuenta
  autenticada), consistente con cualquier módulo.
- **Credenciales de solo lectura para el motor**: un **rol de base de datos
  read-only dedicado**, provisionado **fuera de banda** (infra/deploy, secreto en
  SOPS), consumido por un **segundo pool** de conexión. Un **preflight al
  arranque** verifica que el rol existe y es de solo lectura; si falla, **falla
  ruidoso** y no sirve reportes (no degrada silenciosamente).
- **BC `reporting` nuevo** (capacidad de catálogo). Aggregate `report` con
  metadatos **baratos declarados** (`definitionKey`, `name`, `description`,
  `category`, `owner`, `updateFrequency`, `selection` jsonb, `isSystem`,
  `accountId`, `visibility`, `tenantId` + auditoría) y metadatos **calculados**
  cacheados de la última ejecución (`lastRunAt`, `lastRowCount`). Más un pivot de
  **favoritos por cuenta** que **calca el patrón de `HubAppAccount`**
  (preferencia por cuenta resuelta desde el JWT vía `@CurrentAccount()`, lazy
  upsert idempotente).
- **Frontend**: 
  - **Visor genérico** de reporte: columnas **dinámicas en runtime** reutilizando
    `@aurora/components/data-table` (paginación, export, column-toggle,
    composables). Piezas nuevas: `buildReportColumns` (mapeo `columnMeta →
    ColumnDef`, `type → cell renderer`), un fetch adapter (callback de paginate
    para modo server), y un **form de filtros genérico** derivado de
    `FilterDescriptor[]`.
  - **Catálogo maestro-detalle** (NO launchpad/tiles): a la izquierda, lista de
    reportes **agrupada por categoría** + sección de **favoritos**, cards con
    nombre/categoría/badges (filas + última actualización) + estrella de favorito
    + buscador; a la derecha, el **visor del reporte seleccionado en sitio**.
    Estados: poblado, sin selección, cargando (skeleton), resultado demasiado
    amplio (cap superado), error de ejecución, sin permiso. Detalle visual en el
    design handoff (`design_handoff_reportes/`).
- **Relajación documentada de aislamiento de datos**: para reportes se permiten
  **joins físicos SQL entre tablas de distintos BCs** (read-only, fase tardía).
  Es una relajación del principio de aislamiento de datos a documentar en
  `design.md`; **no** es una violación de HR-BRIDGES-001 (que gobierna imports TS
  cross-BC), porque el motor vive en `@aurora` y los cubos se registran por
  inversión, sin imports `@app → @app`.

**FUERA DE ALCANCE** (explícito):

- **Escenario B**: que el usuario *componga* sus propias instancias de reporte
  (report builder). Aquí solo se *consumen* reportes pre-construidos.
- **Sparklines / pre-agregaciones / materializaciones**.
- **RLS de Postgres** como modelo de aislamiento. Se evalúa y se **aplaza a una
  fase 2 aditiva** (sería un segundo modelo de aislamiento divergente y
  platform-wide). El rol read-only + preflight de esta fase migra a RLS sin
  reescritura (solo añadir policies).
- **Pivot / TanStack grouping** en el visor (futuro).

## Capabilities

### New Capabilities

- `report-engine`: el motor de agregación declarativo en `@aurora` — el modelo
  CUBO (definición/whitelist + cardinalidad + columna de tenant por tabla +
  `resultMode`) e INSTANCIA (`selection` jsonb validada), el registro de cubos por
  inversión (`provideReport`/`AURORA_REPORT`), el contrato único
  `executeReport(key, { params, pagination?, sort?, filters? })` con los dos
  result modes (`client` con cap de filas; `server` con count de grupos, orden
  estable, `WHERE` para dimensiones / `HAVING` para medidas), el builder Sequelize
  POJO+raw, el scoping de tenant app-level desde `account.dTenants`
  (escalar→`IN` / array→`overlap`) por cada tabla, el rol DB read-only dedicado +
  segundo pool y el preflight fail-fast de arranque.
- `report-catalog`: el BC `reporting` — el aggregate `report` (metadatos baratos
  declarados + metadatos calculados de última ejecución `lastRunAt`/`lastRowCount`),
  los favoritos por cuenta (pivot que calca `HubAppAccount`: preferencia
  exclusiva de la cuenta del JWT, lazy upsert idempotente), y la consulta del
  catálogo agrupado por categoría con sección de favoritos.
- `report-viewer`: el visor genérico de reporte en frontend (columnas dinámicas
  en runtime sobre `@aurora/components/data-table`, `buildReportColumns`, fetch
  adapter de paginación server, form de filtros genérico desde
  `FilterDescriptor[]`, export y estados poblado/sin-selección/cargando/
  resultado-amplio/error/sin-permiso) y el catálogo maestro-detalle (lista
  agrupada + favoritos + buscador a la izquierda, visor en sitio a la derecha).

### Modified Capabilities

<!-- No existe ninguna spec archivada bajo openspec/specs/; el subsistema de
reportes es íntegramente nuevo. No se modifican requisitos de capacidades
previas. -->

None

## Business rules affected

- **BR-HUB-APP-ACCOUNT-001 — `mantiene`**: el pivot de favoritos del BC
  `reporting` **replica el patrón** de esta regla (la preferencia pertenece
  exclusivamente a la cuenta autenticada por el JWT vía `@CurrentAccount()`; el
  cliente nunca envía `accountId`). NO se modifica la regla de `hub`; se cita como
  referencia del invariante que el nuevo pivot honra por análogo.

### Nuevas

- BR-REPORT en `reporting/report` — El motor SIEMPRE scopea por tenant: toda
  ejecución de reporte añade el predicado de tenant desde `account.dTenants`
  (escalar→`IN` / array→`overlap`) por cada tabla declarada por el cubo; un cubo
  sin columna de tenant declarada en alguna de sus tablas no es ejecutable.
- BR-REPORT en `reporting/report` — La selección (`INSTANCIA`/`selection`
  jsonb) solo es válida si todas sus dimensiones, medidas, filtros y orden están
  en la whitelist del cubo (`CUBO`); cualquier campo fuera de la whitelist
  invalida la ejecución.
- BR-REPORT en `reporting/report` — El resultado de un reporte está acotado por
  un cap de filas duro en modo `client`; superar el cap no devuelve datos
  parciales sino el estado "resultado demasiado amplio" que obliga a filtrar o
  agrupar más.
- BR-REPORT-FAVORITE en `reporting/report-favorite` — El favorito de un reporte
  pertenece exclusivamente a la cuenta autenticada (análogo a
  BR-HUB-APP-ACCOUNT-001): la fila pivot se crea/modifica solo para
  `currentAccount.id`, lazy upsert idempotente, el cliente nunca envía
  `accountId`.

> Los identificadores definitivos (número de secuencia) los asigna
> `/business-rules:promote` tras `/opsx:archive`, creando el scaffold en el
> fichero destino con estado `proposed` y marcadores `[VERIFICAR]`.

## Harness rules applicable

- **HR-PORTS-001 — COMPLY**: el motor `report-engine` vive en
  `backend/src/@aurora/**` y toda dependencia cross-layer hacia `@app` (cubos,
  cuenta autenticada para el scoping, segundo pool/rol read-only) se resuelve por
  **puerto + adapter con inversión de dependencias** (`provideReport` /
  `AURORA_REPORT`, idiom `AURORA_WIDGET`). No hay import directo `@aurora → @app`.
- **HR-BRIDGES-001 — COMPLY**: no hay imports TS `@app → @app`. Los cubos de cada
  BC se **registran por inversión** en el motor `@aurora`. La relajación de
  permitir **joins físicos SQL** entre tablas de distintos BCs es una relajación
  del principio de **aislamiento de datos** (read-only, fase tardía), NO de la
  regla literal de imports cross-BC de HR-BRIDGES-001; se documenta como decisión
  de diseño en `design.md`. Cualquier puerto/adapter cross-BC que se necesitara
  iría en `backend/src/@bridges/**`.
- **HR-ACL-001 — COMPLY**: los adapters y el transporte usan los **tipos
  canónicos de `@api/graphql`** para los aggregates `report`/favoritos; el
  estrechamiento de `selection: jsonb` (`JSON`) se hace con una **assertion
  localizada en el punto de uso** (o validación runtime con zod/class-validator),
  **nunca** con `as unknown as` ni una interface `Raw*` alcanzada por double cast.
- **HR-MODULES-001 — COMPLY**: los flujos hand-written del BC `reporting` y el
  endpoint `executeReport` se registran por **barrel-and-spread** en el
  `*.module.ts` **generado** correspondiente (`backend/src/@api/reporting/...`),
  editando el fichero generado (reconciliado por `.origin`); **sin** módulo
  paralelo / shadow module.
- **HR-FLOWS-001 — COMPLY**: el endpoint genérico `executeReport` (flujo
  hand-written, no CRUD generado) sigue el patrón **barrel-and-spread + un único
  composite handler**, con el DTO de input tipado desde `@api/graphql` y sin
  duplicar dispatch entre transportes (REST/GraphQL).

## Impact

- **Backend — motor (`@aurora`)**:
  - `backend/src/@aurora/**` — motor de reportes: modelo CUBO/INSTANCIA, builder
    Sequelize (POJO+raw) del GROUP BY, contrato `executeReport`, ambos result
    modes, scoping de tenant app-level, puerto de registro de cubos
    (`provideReport`/`AURORA_REPORT`), preflight de arranque del rol read-only.
- **Backend — BC `reporting` (`@app` / `@api`)**:
  - `blueprint/reporting/**` — schema YAML del BC (aggregate `report` + pivot de
    favoritos por cuenta) y `CONTEXT.md`.
  - `backend/src/@app/reporting/**` — handlers (catálogo, favoritos lazy-upsert,
    cubos del BC, cache de última ejecución).
  - `backend/src/@api/reporting/reporting.module.ts` — registro barrel-and-spread
    del endpoint `executeReport` y de los flujos del BC (fichero generado, editado
    y reconciliado por `.origin`).
- **Frontend (`@aurora` + `app`)**:
  - `frontend/src/@aurora/**` — `buildReportColumns`, fetch adapter de paginación,
    form de filtros genérico desde `FilterDescriptor[]` (reuso de
    `@aurora/components/data-table`).
  - `frontend/src/app/.../reporting/**` — visor genérico + catálogo
    maestro-detalle (referencia visual en `design_handoff_reportes/`).
- **Config / infra / secrets**:
  - Rol de base de datos read-only dedicado (provisionado fuera de banda, secreto
    en SOPS) + segundo pool de conexión. Variables de entorno documentadas.
- **Migración de datos**: tablas nuevas del BC `reporting` (sin migración de datos
  existente). RLS NO en esta fase.
- **Dependencias**: sin nuevas dependencias previstas (reuso de Sequelize y de la
  data-table existente).
- **Tier**: Complex (volumen alto de código custom, motor nuevo fuera de la forma
  estándar de módulo, scoping de tenant, cross-BC). Gates: TDD activo,
  `judgment-day` (dual review en contexto fresco), `/security-review` en contexto
  fresco (toca scoping de tenant, rol DB read-only, secreto SOPS y raw SQL).
