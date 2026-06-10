## Context

El bounded context `hub` ya tiene dominio (`cliter/hub/CONTEXT.md`) y esquema autorizado
(`cliter/hub/app.aurora.yaml`, agregado `HubApp`), pero no existe código. Este es **H0 — Fundación
del BC `hub` + dashboard**, primer hito de cuatro (H0 fundación, H1 provisión OAuth, H2 favoritos,
H3 KPIs). H0 produce el módulo CRUD `hub/app` y el dashboard *app launcher* que lo consume.

Restricciones de partida:

- **CLI-first**: el CRUD es **generado** por `catalyst generate` desde el YAML. Los archivos llevan
  la cabecera `@aurora-catalyst-generated` y se reconcilian vía `.origin` (HR-CODEGEN-001). No se
  hand-writea lo que la CLI emite; se regenera y, si hace falta, se edita el archivo generado en su
  sitio.
- **El esquema NO se toca** en este cambio (`app.aurora.yaml` es final para H0).
- **Modo Solution, peso Medium**: TDD obligatorio sobre la lógica hand-written (el dashboard); gate
  `/code-review` tras `apply`.
- **Sin OAuth, sin favoritos, sin KPIs** — H1/H2/H3.

Estado actual relevante del repo:

- Backend: `AppModule` importa los módulos por BC (`IamModule`, `OAuthModule`, …). El patrón para el
  nuevo BC es importar `HubModule` ahí.
- Frontend: el dominio `admin` ya tiene BCs `iam`, `o-auth` y un placeholder `dashboard`
  (`bounded-contexts/dashboard/`, un componente vacío de relleno). El módulo generado sigue la forma
  `bounded-contexts/<bc>/<bc>.navigation.ts` + `<bc>.routes.ts` + `<bc>-icons.providers.ts` +
  `<module>/{index.ts, <module>.columns.ts, features/, data-access/}`, como `iam/tag`.
- `nav-main.ts` agrega los icons por BC vía `...<bc>Icons` (p. ej. `...iamIcons`), inyectados por la
  CLI al emitir `<bc>-icons.providers.ts`.

## Goals / Non-Goals

**Goals:**

- Generar `hub/app` (backend `@api/hub` + `@app/hub`, frontend list + detail) con la CLI, sin tocar
  el YAML.
- Registrar `HubModule` en el `AppModule` del backend.
- Cablear el módulo frontend: rutas del dominio `admin`, navegación del BC, entrada de sidebar con el
  icono del esquema, e icons providers del BC.
- Construir el dashboard *app launcher*: rejilla responsive de tarjetas (name, icon, color, descripción,
  enlace a `url`), con estados de carga y vacío, consumiendo el listado de `HubApp`.
- i18n del módulo y del dashboard (scope `hub`, `es` + `en`) y entradas de `navigation`.

**Non-Goals:**

- Provisión del cliente OAuth en `o-auth`, el puerto cross-BC, y la relación `applicationId` 1:1 → H1.
- Favoritos por usuario → H2.
- KPIs / usage analytics → H3.
- Crear/modificar reglas de negocio (ninguna en H0).
- Modificar `app.aurora.yaml` o el generador (`aurora-catalyst-cli`).

## Decisions

### D1 — CLI-first para el CRUD; el dashboard es lo único hand-written

El módulo `hub/app` se obtiene con `catalyst generate back module --name=hub/app` y
`catalyst generate front module --name=hub/app`. Honra **HR-CODEGEN-001** (`blocking`): los archivos
generados son editables y `.origin` reconcilia; nada de módulos paralelos. El registro de `HubModule`
se hace editando directamente `backend/src/app.module.ts` (mismo patrón que `IamModule`/`OAuthModule`),
sin shadow module — honra **HR-MODULES-001** (`blocking`).

*Alternativa descartada:* hand-writear controllers/handlers/resolvers del CRUD. Rechazada: la CLI los
emite desde el YAML; escribirlos a mano introduce drift y los pisaría la próxima regeneración. La
única parte legítimamente custom es el dashboard, que no es CRUD de un agregado.

### D2 — El dashboard vive en el BC `hub`, no en el placeholder `dashboard`

El dashboard *app launcher* es del HUB y lee `HubApp`; pertenece conceptualmente al BC `hub`. Se
ubica como una feature hand-written dentro de `bounded-contexts/hub/` (p. ej.
`hub/dashboard/features/hub-dashboard.component.ts`), separada del módulo generado `hub/app`. El
placeholder genérico `bounded-contexts/dashboard/` se deja intacto (fuera de alcance).

*Alternativa descartada:* reutilizar el placeholder `dashboard`. Rechazada: acopla una vista
específica del HUB a un BC genérico de relleno y mezcla responsabilidades; el dashboard del HUB debe
poder evolucionar con el BC (H2 favoritos, H3 KPIs).

### D3 — Lectura de datos vía la capa GraphQL de `@aurora/modules/graphql`, reusando el config generado

El dashboard consume el listado de apps activas (`isActive = true`) usando la capa de datos del
proyecto (`@aurora/modules/graphql`) y el `*.graphql.ts` / `list-config` generados del módulo `hub/app`
(query `hubGetApps` / `hubPaginateApps`). No se inventa una query ad-hoc si la generada cubre el caso;
ordena por `sort` ascendente con los `null` al final, en cliente.

*Alternativa descartada:* una nueva query custom solo para el dashboard. Rechazada salvo que la
generada no baste: reusar evita duplicar contrato GraphQL. Si hiciera falta filtrar por `isActive` en
servidor, se hace vía `where` en la llamada, no con un endpoint nuevo.

### D4 — Tarjeta como componente puro presentacional

La tarjeta de app es un componente standalone OnPush con `input()` para el `HubApp` y `output()` /
enlace para la acción de abrir. El dashboard (contenedor) hace el fetch y compone la rejilla; la
tarjeta solo pinta. Esto sigue el patrón container/presentational del proyecto y deja la tarjeta
trivialmente testeable y reusable (H2 podrá decorarla con favoritos sin reescribirla). Composición
con `@aurora/components` cuando exista un candidato de tarjeta/grid en el catálogo (consultar
`*.stories.ts`); si no existe, se compone con primitivas Spartan/Tailwind respetando la escala de
spacing del design system (rejilla responsive, sin valores arbitrarios).

### D5 — i18n con scope `hub` lazy + entradas `navigation`

Las cadenas del dashboard y del módulo van en un scope lazy `hub` (`public/i18n/hub/{es,en}.json`),
cargado vía `provideTranslocoScope('hub')` en las vistas, igual que `iam`. Las etiquetas de columna
del listado usan `label: () => translator?.translate('hub.app.X') ?? 'X'` (reactivas en cambio de
idioma). Las entradas de sidebar/breadcrumb usan claves del scope eager `navigation`.

**Gotcha conocido (memoria del proyecto):** un BC con guion en el nombre (como `o-auth`) rompe `t()`
por el camelCase del alias y exige `scopes: { keepCasing: true }`. `hub` no tiene guion, así que no
aplica; se deja anotado por si H1 introdujera un scope con guion.

### D6 — Estrategia de tests (TDD sobre lo hand-written)

TDD está activo para la lógica hand-written (D2/D4). Runner frontend: `pnpm --filter aurora-front test`
(scopeado al/los archivo(s) bajo prueba, no toda la suite). Se testea **red → green → refactor**:

- `hub-dashboard.component`: ordena por `sort` con `null` al final; muestra empty-state con 0 apps;
  muestra loading mientras resuelve; cada app activa produce una tarjeta.
- `hub-app-card.component`: renderiza name/description; fallback de icono cuando `icon` es null;
  acento por defecto cuando `color` es null; la activación navega a `url`.

Cada test debe **fallar si se rompe la lógica que cubre** (no tautológico). El CRUD generado NO se
testea: es output regenerable por la CLI (exención de TDD para `@aurora-catalyst-generated`). Backend
runner si se necesitara para algo hand-written: `pnpm --filter aurora-back test` (no previsto en H0).

### D7 — Reconciliación de `.origin` tras generar

Tras `catalyst generate`, si aparecen `.origin` (porque algún archivo ya existía o fue editado), se
reconcilian con `catalyst origin list/diff/accept|reject` antes del commit. En H0 el BC es nuevo, así
que no debería haber divergencias; el paso queda en tasks por disciplina.

## Risks / Trade-offs

- **El módulo frontend generado emite list + detail + form, pero `HubApp` excluye `update`** (ver
  `excludedOperations`) → el detalle/form de edición puede quedar inconsistente con un agregado
  create-only + soft-delete. *Mitigación:* tras generar, revisar las vistas generadas y ajustar el
  detail generado para el caso create-only (editar el archivo generado en su sitio; `.origin`
  reconcilia). No hand-writear un módulo paralelo.
- **La query generada podría no filtrar por `isActive`** → el dashboard mostraría apps inactivas.
  *Mitigación:* pasar `where: { isActive: true }` en la llamada de paginación del dashboard (D3),
  sin endpoint nuevo.
- **Drift del codegen backend** (memoria del proyecto: archivos backend generados con CLI viejo
  divergen del template actual y un `ConflictException` 409 puede enmascarar `TypeError`).
  *Mitigación:* generar con la CLI actual, comparar el template antes de parchear y verificar el
  arranque del backend tras registrar `HubModule`.
- **`accessorKey` con dot-path en columnas con relación nullable rompe** (memoria del proyecto). En H0
  `HubApp` no tiene relaciones (la relación `applicationId` llega en H1), así que no aplica; anotado.
- **Acoplar el dashboard al placeholder `dashboard`** sería deuda. *Mitigación:* D2 lo ubica en el BC
  `hub`.

## Migration Plan

1. Generar backend `hub/app` con la CLI; reconciliar `.origin` si aparecen.
2. Registrar `HubModule` en `backend/src/app.module.ts`; regenerar tipos GraphQL; verificar arranque.
3. Generar frontend `hub/app` con la CLI; reconciliar `.origin`.
4. Cablear rutas (`admin/routes.ts`), navegación (`hub.navigation.ts` + barrel) y sidebar
   (`nav-main.ts` icons providers).
5. Crear i18n `public/i18n/hub/{es,en}.json` + entradas `navigation`.
6. (TDD) Tests del dashboard y de la tarjeta → implementar dashboard + tarjeta hand-written.
7. Ajustar las vistas generadas para el caso create-only + soft-delete si la generación dejó UI de
   update inconsistente.
8. `/code-review` sobre el diff (gate Medium) → corregir hallazgos → commit.

**Rollback:** al ser un BC nuevo y aislado, revertir = quitar el import de `HubModule` del `AppModule`,
la ruta del dominio `admin` y la entrada de sidebar; los archivos generados quedan inertes sin
registro. No hay migración de datos destructiva (tabla nueva).

## Open Questions (RESOLVED — apply phase)

- ~~¿El componente de tarjeta/grid del *app launcher* existe ya en `@aurora/components`?~~
  **RESOLVED:** No existe en `@aurora/components` (ningún `*.stories.ts` de card/app-launcher
  en el catálogo). Se compone localmente con Spartan + Tailwind, con helpers puros extraídos y
  testados. Consistent with Decision D4 (Solution mode — NO promotion to `@aurora/components`).

- ~~¿El dashboard del HUB sustituye la entrada genérica `dashboard` como landing tras login?~~
  **RESOLVED (pre-apply decision):** EL HUB DASHBOARD ES EL LANDING POST-LOGIN. El redirect en
  `admin/routes.ts` apunta `path: ''` a `hub/dashboard`. La entrada "Dashboard" del sidebar
  ya apunta a `/hub/dashboard`. El placeholder `bounded-contexts/dashboard/` queda intacto
  pero no es el landing.

- ~~Confirmar que la query generada permite filtrar por `isActive` en `where`.~~
  **RESOLVED:** La query `hubGetApps` acepta `query.where`. El dashboard pasa
  `where: { isActive: { [Operator.eq]: true } }` en la llamada al fetcher, sin endpoint nuevo.
  Si el backend ignora `where` en `getApps`, el filtro se aplica en cliente como fallback
  documentado en D3 — se verifica en integración.

## Resolved Risks (apply phase)

- **`excludedOperations` y "create-only / soft-delete mismatch"** — VOID. Verificado:
  `excludedOperations` en el YAML excluye las operaciones BULK (`update`, `delete`, …); las
  operaciones por ID (`update-by-id`, `delete-by-id`) SON operaciones separadas y SOBREVIVEN
  la exclusión. El módulo generado tiene create + update-by-id + delete-by-id + find +
  find-by-id + get + paginate. El detail/form funciona. El views del list solo muestra delete
  (no edit) porque `update` bulk está excluido, pero delete-by-id sí existe.

- **Icon substitution** — El YAML declara `mat_outline:apps` / `mat_solid:apps`, pero el
  proyecto solo tiene `@ng-icons/lucide`. El generador produce código TypeScript inválido
  (import con dos puntos). Solución: se sustituye por `lucideLayoutGrid` (semánticamente
  equivalente para un app-launcher). La sustitución está documentada en
  `hub-icons.providers.ts` y no afecta al YAML (que es final).
