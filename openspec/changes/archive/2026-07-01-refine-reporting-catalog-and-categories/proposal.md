## Why

El subsistema de reportes (`add-reporting-subsystem`) ya está construido pero
**sin archivar** (vive en su change en curso; ninguna spec suya está en
`openspec/specs/`). Un pase de uso reveló seis fricciones concretas en el
catálogo/visor y un problema de modelo: la **categoría del reporte es hoy un
string libre** (`category: varchar`), lo que impide asociarle un color estable
(el tinte del icono y el punto del catálogo), obliga a agrupar por texto frágil
y no tiene entidad propia que un administrador pueda gestionar.

El color no es cosmético: en el catálogo maestro-detalle, el color de categoría
es la **señal visual primaria** que distingue un reporte de otro de un vistazo
(tinte del icono al 13% alpha + punto de color). Un string libre no garantiza
consistencia — dos reportes escritos "Ventas" y "ventas" pintarían distinto — ni
permite que el color se defina UNA vez y se reutilice.

Además, tres refinamientos son defectos funcionales, no gustos: la **búsqueda por
texto/tipo no filtra** (bug de reactividad: `query` es una propiedad plana, no un
signal, así que el `computed` de filtrado nunca se re-ejecuta al teclear), el
**colapso del catálogo es abrupto** (sin animación) y el **HoverCard descriptivo
se dispara sobre toda la fila** en lugar de solo sobre el icono del reporte.

**Éxito** = existe un aggregate `report_category` gestionable (id, name, color)
con CRUD completo generado; cada `report` referencia su categoría por FK
(`categoryId`) y el color de esa categoría llega por el hilo hasta el icono y el
punto del catálogo; la búsqueda filtra al teclear; el colapso anima suave sin
bloquear el reflow; el HoverCard aparece solo al pasar por el icono; y las
cabeceras de tabla de dimensión/medida siguen el pulido del handoff (§4).

## What Changes

Un pase de **refinamiento** sobre el subsistema de reportes, en dos frentes:

**A) Nuevo aggregate `report_category` (CRUD completo, generado) + FK en `report`.**

- **`report_category`** — aggregate gestionado (list + detail) generado por
  `catalyst generate`. Campos: `id` (auto), `name` (varchar, requerido),
  `color` (hex, requerido). El color usa la **precedente de `hub/app.aurora.yaml`**:
  `type: varchar, maxLength: 8, widget: { type: color-picker }` (no existe un
  tipo `color` en Aurora; el formato hex es una regla de negocio, no del YAML).
- **`report.categoryId`** — nueva FK many-to-one de `report` a
  `report_category` (el hijo declara el FK; el padre declara el inverso
  one-to-many). **Se ELIMINA el campo `category` (string) actual** de `report`.
- **Color por el hilo, no hardcodeado.** El handler de catálogo pasa a hacer
  eager-load de la relación `category` para que el `color` viaje en la respuesta;
  el frontend deja de leer el mapa hardcodeado `CATEGORY_COLORS` y usa el `color`
  del wire (el mapa queda como fallback o se retira).
- **Colores del handoff §7** como semilla: Ventas `#f97316`, Finanzas `#16a34a`,
  RRHH `#8b5cf6`, Operaciones `#3b82f6`, Marketing `#ec4899`, System/genérico
  `#71717a`. El único cubo real sembrado usa categoría `IAM` → se siembra también
  una fila de categoría para `IAM` (color sensato, p. ej. el System `#71717a` o
  un tono propio).
- **SIN migración de datos.** El subsistema es pre-producción (sin archivar, sin
  desplegar); el único dato es el reporte de sistema auto-sembrado de forma
  idempotente. Esquema nuevo + reseed. Nota de operador: quien tenga un esquema
  `reporting` local existente **dropea esas tablas una vez** para que
  `sync({ alter: true })` las recree. Se documenta; NO se diseña SQL de migración
  vía el BC `tools`.

**B) Seis refinamientos de UI del catálogo/visor.**

1. La columna izquierda del catálogo ocupa SIEMPRE el alto disponible completo.
2. Color de categoría en icono + punto de cada reporte, dirigido por la relación
   `report_category` (frente A).
3. Arreglo del bug de búsqueda por texto/tipo (`query` string plano → `signal`).
4. Colapso del catálogo con animación suave **sin** caer en el gotcha del handoff
   §2.4 (no `transition` sobre `width`, que deja la transición "running" y bloquea
   el reflow/colapso). Técnica a fijar en `design.md`.
5. Pulido de cabecera de tabla: dimensiones = doble-chevron (`chevrons-up-down`)
   a la DERECHA de un label alineado a la izquierda; medidas = chevron a la
   IZQUIERDA de un label alineado a la derecha, `tabular-nums` (handoff §4).
6. El HoverCard descriptivo aparece SOLO al pasar por el ICONO del reporte, no
   sobre toda la fila.

**FUERA DE ALCANCE** (explícito):

- Migración de datos / SQL de migración (no procede: pre-producción, reseed).
- Report builder (Escenario B), sparklines, RLS — siguen aplazados como en el
  change base.
- Cualquier cambio del motor `report-engine` (`@aurora/report-engine`): el color
  y la categoría son metadatos del catálogo, no del motor de agregación.

## Capabilities

### New Capabilities

- `report-category`: el aggregate `report_category` del BC `reporting` — CRUD
  completo generado (list + detail), campos `name` (requerido) y `color` (hex,
  requerido, `color-picker`); la relación many-to-one `report.categoryId →
  report_category` que reemplaza el string `category`; y el flujo del color de
  categoría por el hilo hasta el catálogo (handler eager-load de la relación →
  `color` en la respuesta → tinte del icono al 13% alpha + punto del catálogo),
  sustituyendo el mapa hardcodeado del frontend.

### Modified Capabilities

<!--
El subsistema de reportes (report-engine / report-catalog / report-viewer) NO
está archivado: sus specs viven solo en el change `add-reporting-subsystem`, no
en `openspec/specs/`. Por diseño del parser de OpenSpec, un delta `MODIFIED` debe
apuntar a una spec archivada existente; aquí no la hay. Por eso este change NO
autora deltas `MODIFIED` contra specs inexistentes. Los seis refinamientos de UI
y el cambio `category` → `categoryId` del aggregate `report` se expresan:
  - como requisitos ADDED de la capacidad NUEVA `report-category` (los que
    pertenecen al color de categoría dirigido por la relación), y
  - en prosa de proposal / design / tasks (el resto de refinamientos de UI y el
    reemplazo del string `category`), no como delta contra una spec sin archivar.
Rationale ampliado en design.md (D1). Cuando `add-reporting-subsystem` se archive,
sus specs y este refinamiento consolidarán de forma coherente.
-->

None

## Business rules affected

### Nuevas

- `BR-REPORT-CATEGORY` en `reporting/report-category` — El `color` de una
  categoría DEBE ser un código hexadecimal RGB válido (`#rrggbb`, 7 caracteres
  incluyendo `#`); un valor que no case el formato invalida la creación/edición.
  (El YAML declara `maxLength: 8` y `color-picker`; la validación de formato es
  concern de regla de negocio, no del esquema — se declara aquí y se cristaliza
  post-archive vía `/business-rules:promote`.)
- `BR-REPORT-CATEGORY` en `reporting/report-category` — El `name` de una
  categoría DEBE ser único (no puede haber dos categorías con el mismo nombre):
  la categoría es la unidad de clasificación y agrupación del catálogo; nombres
  duplicados romperían la agrupación y la asociación de color.

> Los identificadores definitivos (número de secuencia) los asigna
> `/business-rules:promote` tras `/opsx:archive`, creando el scaffold en
> `cliter/reporting/business-rules/report-category.md` con estado `proposed` y
> marcadores `[VERIFICAR]`.

## Harness rules applicable

- **HR-CODEGEN-001 (generated-editable) — COMPLY**: `report_category` es un
  aggregate generado por `catalyst generate`. El handler de catálogo
  (`reporting-get-reporting-catalog-report.handler.ts`) y el seed
  (`reporting-system-reports.seed.ts`) que se editan llevan el header
  `@aurora-catalyst-generated`; se editan **directamente** (el `.origin` reconcilia
  la regeneración). **NO** se crea ningún módulo/fichero paralelo (shadow module)
  para esquivar el generado.
- **HR-MODULES-001 — COMPLY**: `report_category` se integra en el
  `reporting.module.ts` **generado** por barrel-and-spread propio del codegen; no
  se añade composición root paralela.
- **HR-ACL-001 — COMPLY**: el handler de catálogo, al hacer eager-load de la
  relación `category`, usa los **tipos canónicos de `@api/graphql`** que
  regeneran con el cambio de YAML (`ReportingReportCategory`, `categoryId` en
  inputs). Cualquier estrechamiento se hace con assertion localizada, **nunca**
  con `as unknown as` ni interface `Raw*` por double cast (regla content-blocked).
- **HR-PORTS-001 — COMPLY**: no se toca el motor `@aurora/report-engine`; no hay
  dependencia cross-layer nueva. El color es metadato del catálogo (`@app` / `@api`).

## Impact

- **Schema (backend, fuente de la verdad)**:
  - `cliter/reporting/report-category.aurora.yaml` — **nuevo** aggregate
    (`id`, `rowId`, `name`, `color` color-picker, relación inversa `reports`
    one-to-many, timestamps).
  - `cliter/reporting/report.aurora.yaml` — **editado**: se elimina el campo
    `category` (varchar) y se añade `categoryId` (FK many-to-one a
    `report-category`, `index: index`, `nullable: false`).
- **Backend generado (`@app` / `@api`)** (tras `catalyst generate reporting`):
  - `backend/src/@app/reporting/report-category/**` y
    `backend/src/@api/reporting/report-category/**` — CRUD scaffold nuevo.
  - `backend/src/@api/graphql.ts` — regenera: `ReportingReportCategory`,
    `report.categoryId`, `report.category` (relación); desaparece el escalar
    `report.category: String!`.
- **Backend hand-written editado**:
  - `backend/src/@app/reporting/report/application/get-reporting-catalog/reporting-get-reporting-catalog-report.handler.ts`
    — eager-load de la relación `category` (añadir `include`), para que `color`
    llegue al wire. Lógica de agrupación por lo demás intacta.
  - `backend/src/@app/reporting/report/infrastructure/seeds/reporting-system-reports.seed.ts`
    — sembrar filas de `report_category` primero (colores §7 + `IAM`), luego
    resolver nombre de categoría → `categoryId` UUID al sembrar el/los reportes de
    sistema (hoy hace `category: cube.category ?? 'System'`).
  - `backend/src/@app/reporting/report/infrastructure/seeds/report-cube.types.ts`
    — el `ReportCube.category?: string` sigue siendo el nombre lógico; el seed lo
    resuelve a FK (no cambia el tipo del cubo).
- **Frontend (`@aurora` + `app`)**:
  - `frontend/src/@aurora/modules/report-viewer/report-viewer.types.ts` — el color
    de categoría pasa a venir del wire; `CATEGORY_COLORS` queda como fallback o se
    retira (`FAVORITES_COLOR` se mantiene).
  - `frontend/src/app/domains/admin/bounded-contexts/reporting/report-catalog/report-catalog.component.ts`
    — (1) `query` string → `signal('')` + binding ngModel; (2) `categoryColor`
    dirigido por el `color` de la relación; (3) colapso animado sin `transition`
    sobre `width`; (4) `hlmHoverCardTrigger` movido de la fila al icono; (5)
    columna izquierda a alto completo.
  - `frontend/src/@aurora/components/data-table/components/sort-button.component.ts`
    — cabecera: doble-chevron `chevrons-up-down` en dimensiones (a la derecha del
    label), chevron a la izquierda en medidas. **Infra compartida** (Roles y otras
    tablas la usan) — decisión global-vs-scoped en `design.md` (D5).
  - `frontend/public/i18n/reporting/{es,en}.json` — labels de `report-category`.
  - Frontend `report-category` CRUD generado bajo
    `frontend/src/app/domains/admin/bounded-contexts/reporting/report-category/**`.
- **Migración de datos**: **ninguna** (pre-producción; reseed idempotente). Nota
  de operador: dropear tablas `reporting` locales una vez para que
  `sync({ alter: true })` recree el esquema con la FK.
- **Dependencias**: sin nuevas dependencias (reuso de `au-color-picker`,
  `au-data-table`, `au-sort-button` existentes).
- **Tier**: **Complex** (aggregate nuevo con CRUD + FK + reemplazo de campo +
  cambio de contrato GraphQL + varios refinamientos hand-written de UI cruzando
  frontend/backend e infra compartida). Gates: **TDD activo** para la lógica
  hand-written (ver tasks: qué la tiene y qué no); **judgment-day** (dual review en
  contexto fresco) antes de archivar.

  **Security-review — NO se dispara.** Evaluado contra el gate de superficie: el
  CRUD de `report_category` es generado con guards `@Auth` estándar (misma
  superficie que cualquier aggregate del proyecto); no hay raw SQL nuevo (el
  eager-load usa `include` de Sequelize, no query cruda), ni secretos, ni
  endpoints públicos nuevos, ni uploads, ni cripto. El arreglo de búsqueda es puro
  frontend. La superficie de seguridad (auth/authz, SOPS/env, raw queries) queda
  **intacta** → el gate no corre (una alarma que siempre suena no avisa a nadie).
