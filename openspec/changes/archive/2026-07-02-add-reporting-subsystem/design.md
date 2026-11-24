## Context

Aurora Catalyst no tiene forma de explorar datos agregados: hoy cada listado es
CRUD plano (paginate + detalle). El subsistema de reportes (change
`add-reporting-subsystem`, Complex tier) introduce un motor de agregación
declarativo, un BC de catálogo (`reporting`) y un visor genérico de frontend, de
modo que cada reporte nuevo cueste ~configuración (un "cubo") y no ~código.

Este `design.md` fija el **cómo** a nivel arquitectónico. Las decisiones vienen
de un explore ya cerrado (engram `architecture/reporting-subsystem` +
`architecture/tenant-scoping-mechanism`); aquí se materializan, no se reabren.

Restricciones de partida que condicionan el diseño:

- **No hay solución de tenants implementada en Catalyst.** El patrón legacy
  `@TenantConstraint` (aurora-back, `src/@api/iam/shared/decorators/`) NO se
  migró; `core-back` v2.0.0 NO exporta `TenantPolicy`/`TenantConstraint` (la
  skill `catalyst-nestjs-primitives` los lista por error — drift conocido). El
  CLI sí tiene plantillas con el patrón (`paginate-with-tenant-constraint`), así
  que la dirección de Catalyst para tenants es **app-level (decorador), no RLS**.
- **`account.dTenants`** es el conjunto de tenants accesibles YA RESUELTO
  (jerarquía aplanada aguas arriba, prefijo `d` = derived, como `dPermissions.all`).
  El scoping solo lo LEE; no resuelve jerarquía.
- El modelo de datos de tenant puede ser **escalar** (`tenantId` FK → filtro `IN`)
  o **array** (`tenantIds uuid[]` + GIN → filtro `overlap` `&&`), según
  `architecture/multi-tenancy-data-model`. El motor debe soportar AMBOS.

## Goals / Non-Goals

**Goals:**

- Un motor de agregación genérico en `@aurora` que ejecute GROUP BY declarados por
  "cubos", con un único contrato `executeReport`.
- Scoping de tenant **inviolable** y centralizado: toda ejecución filtra por
  `account.dTenants`, por CADA tabla del cubo (no solo la de hechos).
- Aislar la ejecución del motor con un **rol de BD read-only dedicado** + segundo
  pool, con preflight fail-fast al arranque.
- Soportar `resultMode` `client` y `server` desde el día uno bajo un único
  contrato.
- Un BC `reporting` con el aggregate `report` (catálogo) + favoritos por cuenta.
- Un visor genérico de frontend con columnas dinámicas en runtime, reusando
  `@aurora/components/data-table`, y un catálogo maestro-detalle (no launchpad).

**Non-Goals (explícitos):**

- **Escenario B** — que el usuario COMPONGA sus propias instancias (report
  builder). Aquí solo se CONSUMEN reportes pre-construidos.
- **RLS de Postgres** como modelo de aislamiento — aplazado a una fase 2 aditiva
  (ver D4). El rol read-only + preflight de esta fase migra a RLS sin reescritura.
- **Sparklines / pre-agregaciones / materializaciones**.
- **Pivot / TanStack grouping** en el visor.

## Decisions

### D1 — Placement del motor en `@aurora` + registro de cubos por inversión (HR-PORTS-001, HR-BRIDGES-001 COMPLY)

El motor (`report-engine`) es una **primitiva de framework**: vive en
`backend/src/@aurora/**`, no en ningún BC. La razón es que el motor no conoce
ningún dominio concreto; conoce el modelo CUBO/INSTANCIA y sabe construir y
ejecutar el SQL. Los reportes concretos pertenecen a los BCs.

Para que un BC dé de alta sus cubos SIN que el motor (`@aurora`) importe del BC
(`@app`) — lo que invertiría la dependencia de capa y violaría **HR-PORTS-001** —
los cubos se **registran por inversión de dependencias**, calcando el idiom de
`AURORA_WIDGET`:

```ts
// @aurora — token multi-provider
export const AURORA_REPORT = Symbol('AURORA_REPORT');

// helper que cada BC usa en su módulo (generado, barrel-and-spread)
export function provideReport(cube: ReportCube): Provider {
  return { provide: AURORA_REPORT, useValue: cube, multi: true };
}

// el registry del motor recibe todos los cubos por inyección, no por import
@Injectable()
export class ReportRegistry {
  constructor(@Inject(AURORA_REPORT) private readonly cubes: ReportCube[]) {}
}
```

El flujo de control queda: `@app/<bc>` → `provideReport(cube)` → DI → `@aurora`.
NUNCA `@aurora` → `@app`. El motor solo depende del puerto/token, no del BC.

**HR-PORTS-001 COMPLY**: el motor en `@aurora/**` resuelve toda dependencia
cross-layer hacia `@app` (cubos, cuenta autenticada para el scoping, segundo
pool/rol read-only) por puerto + adapter con inversión. No hay import directo
`@aurora → @app`.

**HR-BRIDGES-001 COMPLY (regla de imports TS)**: no hay imports `@app → @app`.
Cada BC registra sus cubos por inversión. Cualquier puerto/adapter cross-BC que
se necesitara (p. ej. leer metadatos de un BC supplier) iría en
`backend/src/@bridges/**` por el patrón canónico (read port = DTO consumer-shaped
en territorio del consumer; write port = tipo upstream verbatim en territorio del
supplier).

**Alternativa considerada — motor dentro del BC `reporting` (rechazada):** habría
forzado a `reporting` a importar de cada BC con cubos (`@app → @app`), violando
HR-BRIDGES-001, y habría acoplado una primitiva genérica a un dominio concreto.

### D1-bis — Relajación documentada del aislamiento de datos: joins SQL físicos cross-BC

**Esta es la decisión que el proposal marcó para registrar AQUÍ.**

El SQL crudo de un cubo PUEDE hacer **joins físicos entre tablas de distintos
bounded contexts** (p. ej. `sales.order` JOIN `iam.account`). Esto es una
**relajación del principio de AISLAMIENTO DE DATOS**, justificada porque los
reportes son una capa **tardía y de solo lectura**: no mutan, no orquestan
dominio, solo agregan datos existentes.

Es importante separar dos cosas que se confunden:

- **HR-BRIDGES-001 gobierna imports TypeScript cross-BC** (`@app/<bc>` no importa
  de `@app/<other-bc>`). Esta regla se respeta **al pie de la letra**: no hay
  imports cross-BC; los cubos se registran por inversión.
- **El aislamiento de datos a nivel SQL** (que cada BC consulte solo sus tablas)
  es un principio MÁS BLANDO que aquí se relaja conscientemente. **No es una
  violación de HR-BRIDGES-001**, porque esa regla habla de imports TS, no de
  joins SQL.

Trade-off aceptado: un join cross-BC acopla el cubo al esquema físico de dos BCs;
si un BC renombra una columna, el cubo que la joinea se rompe. Se asume porque (1)
el cubo es la única pieza que conoce esos nombres, está versionada en código y es
read-only; (2) la alternativa (exponer cada agregación cross-BC por un puerto de
bridge) multiplicaría la infraestructura sin valor para una capa de lectura. La
relajación se circunscribe a los cubos del motor; ningún otro código gana licencia
para joins cross-BC.

### D2 — CUBO (definición en código) vs INSTANCIA (selección en jsonb); la cardinalidad es load-bearing

Dos conceptos distintos, deliberadamente separados:

- **CUBO** = la **definición en código** (parte del cubo registrado por inversión).
  Es la **whitelist** de lo que se puede consultar:
  - `key` / nombre.
  - Dimensiones permitidas (columnas de texto para agrupar) y medidas permitidas
    (columnas numéricas a agregar, con su función: `SUM`/`AVG`/`COUNT`/…).
  - Los **joins** declarados, **cada uno con su cardinalidad** (`one` vs `many`).
  - Los **time-grains** permitidos para dimensiones temporales (día/mes/año).
  - La **columna de tenant POR cada tabla/join** (+ si es array) — ver D3.
  - `resultMode: 'client' | 'server'` (default `client`).
- **INSTANCIA** = un `jsonb` (`selection`) con la **selección concreta**:
  qué dimensiones, qué medidas, qué filtros y qué orden. Es lo que el usuario (o
  el reporte pre-construido) elige DENTRO de la whitelist.

**Validación**: una `selection` solo es válida si TODAS sus dimensiones, medidas,
filtros y orden están en la whitelist del cubo. Cualquier campo fuera → ejecución
inválida (regla declarada `BR-REPORT`).

**La cardinalidad es load-bearing, no decorativa.** Un join `one→many` multiplica
las filas de la tabla de hechos (fanout): `SUM(amount)` sobre un join que
multiplica filas devuelve un número inflado, silenciosamente incorrecto. Por eso
el motor **rechaza medidas no seguras sobre joins multiplicadores**: si una medida
agrega una columna de la tabla "uno" a través de un join "muchos", el resultado
estaría corrupto y el motor no lo ejecuta (en lugar de devolver un número
plausible pero falso). La cardinalidad declarada en el cubo es lo que permite al
motor saber qué agregaciones son seguras.

### D3 — Scoping de tenant app-level, por tabla, en el control point (BR-REPORT)

Se replica la **lógica** de `@TenantConstraint` (legacy), aplicada al SQL crudo
del cubo — **no RLS**. El builder SIEMPRE añade el predicado de tenant desde
`account.dTenants`:

- Columna de tenant **escalar** → `tenant_col IN (:dTenants)`.
- Columna de tenant **array** → `tenant_col && :dTenants` (overlap; el operador que
  engancha el índice GIN). Atención al caso `IS NULL = visible a todos`: si un cubo
  declara una tabla con `tenantIds` nullable, el predicado es
  `tenant_col IS NULL OR tenant_col && :dTenants` (rama explícita; GIN no cubre el
  NULL).

El cubo declara la columna de tenant **POR cada tabla/join**, no solo por la tabla
de hechos. En una agregación multi-JOIN, omitir el predicado en una tabla
secundaria filtraría datos de otros tenants por la puerta de atrás. Por eso:
**un cubo sin columna de tenant declarada en alguna de sus tablas NO es
ejecutable** (regla declarada `BR-REPORT`).

**Control point único**: el predicado se añade en el endpoint genérico
`executeReport`, vía un **decorador que lee la cuenta autenticada**
(`@CurrentAccount()` / análogo a `@TenantConstraint`). Centralizar el scoping en
un punto — y no dejarlo a cada cubo — es lo que hace el aislamiento robusto: un
cubo nuevo no puede "olvidar" filtrar, porque no es el cubo quien filtra.

**Alternativa considerada — scoping por cubo (rechazada):** delega el invariante
de seguridad a cada autor de cubo; una sola omisión filtra datos cross-tenant.
Inaceptable para una garantía de aislamiento.

### D4 — Credenciales read-only: rol de BD dedicado + segundo pool + preflight fail-fast (RLS = fase 2 aditiva)

El motor ejecuta SQL crudo agregando tablas de varios BCs. Defensa en profundidad:
además del scoping app-level (D3), el motor usa un **rol de base de datos
read-only dedicado**, de modo que ni un bug en el builder pueda mutar datos.

- El rol se **provisiona fuera de banda** (infra/deploy), su credencial vive
  cifrada en **SOPS**, y se consume por un **segundo pool de conexión** (separado
  del pool de escritura de la app).
- Un **preflight al arranque** verifica que el rol existe y es read-only. Si falla,
  **falla ruidoso**: el subsistema de reportes no sirve nada (no degrada en
  silencio a usar el pool de escritura — eso reintroduciría el riesgo).

**RLS (Postgres) considerado y aplazado a fase 2 aditiva.** Se evaluó RLS como
modelo de aislamiento y se rechazó PARA AHORA porque sería un **segundo modelo de
aislamiento divergente** y **platform-wide** (la policy vive en las tablas
compartidas de cada BC, no se puede contener a reportes). La decisión clave de
diseño es que el camino actual **A (app-level) + ro (rol read-only) → C (RLS)** es
**ADITIVO, sin reescritura**:

- RLS se activaría con `ENABLE ROW LEVEL SECURITY` **sin `FORCE`** (híbrido: el
  owner/app bypassa la policy y sigue funcionando; el rol de reportes queda
  filtrado por la policy).
- Por petición/transacción: `set_config('app.accessible_tenants', <array>, true)` +
  policy `USING (tenant_id = ANY(current_setting('app.accessible_tenants')::uuid[]))`.
- El DDL de RLS (`ENABLE`/`CREATE POLICY`) **no lo emite `sync()` de Sequelize**;
  se emitiría por **codegen** (`tenant: true` en `*.aurora.yaml` → policies) +
  un preflight de drift que verifique que las policies esperadas existen.
- **Footgun documentado**: con `sync()` la app POSEE las tablas, y el owner salta
  RLS por defecto; si algún día se quiere forzar el aislamiento también al owner,
  haría falta `FORCE ROW LEVEL SECURITY` — pero eso rompería el híbrido. Por eso
  RLS-now no se adopta a la ligera.

El preflight de esta fase (verificar rol read-only) extiende naturalmente al
preflight de fase 2 (verificar también las policies), sin tirar nada.

### D5 — Contrato único `executeReport`, dos result modes bajo el mismo SQL de cubo

Un único contrato:

```ts
executeReport(key, { params, pagination?, sort?, filters? })
  : { columns: ColumnMeta[]; rows: Row[]; meta: ExecutionMeta }
```

El **SQL del GROUP BY del cubo es el mismo** en ambos modes; solo cambia "la cola"
(cómo se acota y pagina el resultado). El cubo declara su `resultMode` (default
`client`):

- **`client`**: una sola pasada con un **cap de filas duro** (límite, p. ej.
  50.000). Superar el cap NO devuelve datos parciales: devuelve el estado
  "resultado demasiado amplio" que obliga al usuario a filtrar o agrupar más
  (regla declarada `BR-REPORT`). El frontend lo consume con el modo "datos
  estáticos" de la data-table (`useStaticDataTable`): ordena/pagina/filtra en
  cliente sobre el conjunto acotado.
- **`server`**: paginación real en servidor. Añade sobre el SQL base:
  - **`COUNT` de grupos** sobre la subquery del GROUP BY (para el total de
    páginas; contar grupos, no filas crudas).
  - **`ORDER` estable con desempate** (tie-breaker determinista, para que la
    paginación no baile entre páginas).
  - Traducción de la **`SortingState` / `ColumnFilter` de TanStack → params** del
    contrato.
  - Filtro **dimensión → `WHERE`** (se filtra antes de agrupar) vs **medida →
    `HAVING`** (se filtra el agregado, después de agrupar). Distinguirlo es
    semánticamente obligatorio: filtrar una medida en `WHERE` daría un agregado
    distinto.

  El frontend lo consume con `usePaginatedDataTable` (callback de paginate →
  fetch adapter).

**Alternativa considerada — solo `client` ahora, `server` después (rechazada):**
habría obligado a rediseñar el contrato y el frontend cuando llegara el primer
reporte grande. Soportar ambos bajo un flag desde el día uno es barato porque el
SQL base se comparte; el coste incremental de `server` está acotado a la cola.

### D6 — Builder Sequelize POJO + `sequelize.query` raw (no Drizzle/Knex)

El builder construye el SQL del GROUP BY con **Sequelize** (objetos POJO para la
parte estructurada + `sequelize.query` raw para el group-over-joins que el ORM no
expresa cómodamente). NO se introduce Drizzle ni Knex.

**Por qué Sequelize y no un query-builder dedicado:** el proyecto ya es Sequelize
de punta a punta; el segundo pool read-only es una segunda instancia/conexión
Sequelize, reutilizando configuración, tipos y conocimiento del equipo. Meter
Drizzle/Knex solo para el motor añadiría una segunda gramática de queries, una
dependencia nueva y un punto de divergencia, sin ganancia: la agregación con joins
y `HAVING` se expresa bien con `sequelize.query` raw parametrizado (que además es
lo natural para el SQL crudo que el scoping de tenant inyecta).

**Trade-off**: el SQL raw exige parametrización disciplinada (nunca interpolar
`account.dTenants` ni la selección como string) para no abrir SQL injection; se
cubre con binds parametrizados y validación de la `selection` contra la whitelist
(D2). El gate `/security-review` audita esto (toca raw SQL).

### D7 — BC `reporting`: aggregate `report` + favoritos calcando `HubAppAccount` (HR-MODULES-001, HR-FLOWS-001, HR-ACL-001 COMPLY)

El BC `reporting` (`report-catalog`) aporta el catálogo:

- **Aggregate `report`** con dos clases de metadatos:
  - **Declarados (baratos)**: `definitionKey`, `name`, `description`, `category`,
    `owner`, `updateFrequency`, `selection` (jsonb, la INSTANCIA), `isSystem`,
    `accountId`, `visibility`, `tenantId` + auditoría.
  - **Calculados (caché de última ejecución)**: `lastRunAt`, `lastRowCount` — se
    actualizan tras ejecutar; alimentan los badges del catálogo sin recomputar.
- **Favoritos por cuenta** — un pivot que **calca el patrón de `HubAppAccount`**
  (referencia `BR-HUB-APP-ACCOUNT-001`, que se `mantiene`, no se modifica): la
  preferencia pertenece EXCLUSIVAMENTE a la cuenta autenticada por el JWT, resuelta
  vía `@CurrentAccount()`; el cliente NUNCA envía `accountId`; lazy upsert
  idempotente (regla declarada `BR-REPORT-FAVORITE`).
- **Consulta del catálogo** agrupado por categoría + sección de favoritos.

**HR-MODULES-001 COMPLY**: los flujos hand-written del BC y el endpoint
`executeReport` se registran por **barrel-and-spread** en el `*.module.ts`
**generado** (`backend/src/@api/reporting/reporting.module.ts`), editando el
fichero generado (reconciliado por `.origin`). SIN módulo paralelo / shadow module.

**HR-FLOWS-001 COMPLY**: el endpoint genérico `executeReport` (flujo hand-written,
no CRUD generado) sigue el patrón barrel-and-spread + **un único composite
handler**, con el DTO de input tipado desde `@api/graphql`, sin duplicar dispatch
entre transportes (REST/GraphQL).

**HR-ACL-001 COMPLY**: adapters y transporte usan los **tipos canónicos de
`@api/graphql`** para `report`/favoritos; el estrechamiento de `selection: jsonb`
se hace con **assertion localizada en el punto de uso** (o validación runtime
zod/class-validator), NUNCA con `as unknown as` ni una interface `Raw*` alcanzada
por double cast (esta regla es content-blocked).

### D8 — Frontend: visor genérico sobre `@aurora/components/data-table` + catálogo maestro-detalle

El visor (`report-viewer`) **reutiliza** `@aurora/components/data-table` con sus
composables (paginación, export, column-toggle). Las columnas dinámicas en runtime
están soportadas tal cual por la data-table. Piezas NUEVAS en `frontend/src/@aurora/**`:

- **`buildReportColumns`**: mapea el `columnMeta` que devuelve `executeReport` a
  `ColumnDef` de TanStack, y el `type` de cada columna a su cell renderer
  (dimensión de texto alineada a la izquierda; medida numérica a la derecha,
  formateada es-ES con unidad €/%, `tabular-nums`).
- **Fetch adapter**: callback de paginate que traduce el estado de la tabla a la
  llamada `executeReport` (modo `server`).
- **Form de filtros genérico** derivado de `FilterDescriptor[]` (el descriptor de
  filtros del cubo → controles del form).

**Catálogo maestro-detalle (NO launchpad/tiles)** — referencia visual completa en
`design_handoff_reportes/` (alta fidelidad en layout, estados e interacciones;
neutros mapeados a tokens Spartan/Tailwind, NO a los hex del prototipo; los colores
de categoría sí son intencionales). El prototipo `Reportes.dc.html` es React +
estilos inline como vehículo de previsualización; se **recrea** en Angular +
Spartan, no se porta. Estructura:

- **Izquierda** (panel maestro, ~376px, colapsable a rail de 54px): lista de
  reportes **agrupada por categoría** + sección de **favoritos** arriba; cards con
  nombre/categoría/badges (`lastRunCount` filas + `lastRunAt` última actualización)
  + estrella de favorito + buscador (filtra por nombre/categoría). **HoverCard**
  Spartan (openDelay ~320ms / closeDelay ~160ms) para la descripción sin recargar
  la card.
- **Derecha** (panel detalle): el visor del reporte seleccionado **en sitio**
  (cabecera con metadatos + barra de filtros + tabla), sin navegar.
- **6 estados** derivados de la petición (no del control "demo" del prototipo):
  poblado, sin selección, cargando (skeleton shimmer), resultado demasiado amplio
  (cap superado → D5), error de ejecución, sin permiso.

Gotchas del handoff a respetar: usar `min-width`/`max-width` además de `width` al
colapsar (el flex item no encoge por `min-width:auto`); NO animar el ancho con
`transition` (deja la transición "running" y bloquea el reflow); evitar
`transition` sobre propiedades cuyo valor depende del cambio de tema vía variables.

## Risks / Trade-offs

- **[Joins SQL físicos cross-BC acoplan cubos al esquema de otros BCs]** (D1-bis):
  un renombrado de columna en un BC rompe el cubo que la joinea. Mitigación: el
  cubo es read-only, versionado en código y la única pieza que conoce esos nombres;
  la relajación se circunscribe a cubos. Se asume conscientemente.
- **[SQL raw → riesgo de injection / fanout silencioso]** (D2, D6): la `selection`
  y `account.dTenants` nunca se interpolan como string; binds parametrizados +
  validación contra whitelist + rechazo de medidas no seguras sobre joins
  multiplicadores. Gate `/security-review` en contexto fresco (toca raw SQL +
  scoping + secreto SOPS).
- **[Omisión de scoping = fuga cross-tenant]** (D3): mitigada centralizando el
  predicado en el control point (no por cubo) y haciendo NO ejecutable un cubo sin
  columna de tenant en alguna de sus tablas.
- **[Preflight / rol read-only mal provisionado]** (D4): falla ruidoso al
  arranque; el subsistema no sirve nada en vez de caer al pool de escritura.
  Documentar las env/secrets SOPS y el procedimiento de provisión fuera de banda.
- **[Cap de filas en modo client deja reportes grandes sin servir]** (D5):
  mitigado por el estado "resultado demasiado amplio" (guía al usuario a filtrar)
  y por la opción de marcar el cubo como `server` desde el día uno.
- **[Drift de skill catalyst-nestjs-primitives sobre TenantConstraint]**: la skill
  lista `TenantPolicy`/`TenantConstraint` como primitivas upstream cuando NO existen
  en core-back v2.0.0. No bloquea este change (replicamos la lógica, no importamos
  la primitiva), pero conviene corregir la skill en un slice aparte.

## Migration Plan

Cambio **aditivo**: tablas nuevas del BC `reporting` (sin migración de datos
existentes). RLS NO en esta fase (D4). Orden de despliegue sugerido (fases del
proposal: motor → visor → catálogo), test-first donde haya lógica hand-written:

1. **Motor (`@aurora`)**: modelo CUBO/INSTANCIA, `ReportRegistry` +
   `provideReport`/`AURORA_REPORT`, validación de `selection` contra whitelist,
   chequeo de cardinalidad (medidas seguras). TDD.
2. **Builder + scoping + result modes**: builder Sequelize POJO+raw del GROUP BY,
   predicado de tenant por tabla (escalar→IN / array→overlap), `executeReport` con
   modos `client` (cap) y `server` (count grupos, orden estable, WHERE/HAVING). TDD.
3. **Rol read-only + segundo pool + preflight fail-fast** (provisión fuera de
   banda + secreto SOPS documentados).
4. **BC `reporting`**: `blueprint/reporting/**` (YAML aggregate `report` + pivot
   favoritos + `CONTEXT.md`), handlers (catálogo, favoritos lazy-upsert, cache de
   última ejecución), registro barrel-and-spread del endpoint en el
   `reporting.module.ts` generado.
5. **Frontend `@aurora`**: `buildReportColumns`, fetch adapter, form de filtros
   genérico. TDD donde aplique.
6. **Frontend app**: visor genérico + catálogo maestro-detalle (recreando
   `design_handoff_reportes/` en Spartan).
7. **Gates Complex**: `/security-review` (contexto fresco, ANTES del gate de tier)
   por tocar scoping de tenant, rol DB read-only, secreto SOPS y raw SQL; luego
   `judgment-day` (dual review en contexto fresco). Test runner backend:
   `pnpm --filter aurora-back test`; frontend: `pnpm --filter aurora-front test`.

**Rollback**: el BC `reporting` y el motor son aditivos; sin el rol read-only
provisionado el preflight deja el subsistema inerte (no sirve reportes) sin afectar
al resto de la app. No hay datos que revertir.

## Open Questions

- **Cap de filas exacto en modo `client`** — el handoff cita 50.000 como
  referencia; confirmar el valor definitivo (¿configurable por env / por cubo?).
- **Procedimiento de provisión del rol read-only** — el `GRANT`/`REVOKE` exacto y
  el nombre del rol/segundo pool dependen del entorno de despliegue; a fijar con
  infra (fuera de banda). El preflight debe conocer qué verificar (¿solo `SELECT`
  privilege? ¿membership de un rol concreto?).
- **`updateFrequency` — declarativo informativo vs. ejecución programada** — en
  este slice es metadato declarado (badge); confirmar que no implica scheduler en
  esta fase.
- **Time-grains soportados por el motor** — confirmar el set inicial (día/mes/año)
  y si el truncado temporal se hace en SQL (`date_trunc`) parametrizado por grain.
