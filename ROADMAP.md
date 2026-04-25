# Aurora Catalyst — Roadmap de implementacion

> Generado el 2026-04-16 a partir del analisis cross-project de los 5 proyectos Aurora.
> Cada spec incluye contexto suficiente para ser implementada con IA (Claude Code).

---

## Estado actual

El CLI genera codigo determinista para backend (maduro, ~90 templates) y frontend.
El sistema de hash/lock detecta ficheros modificados por el usuario y evita
sobreescrituras (preservation regions, SPEC-01 ✅).

**Frontend status (post SPEC-08, 2026-04-25):**
- Form extraction: ✅ — el `<form>` vive en `*-form.component.ts` standalone, signal-based,
  embebible en cualquier shell.
- detailMode dialog: ✅ — `*-list.component.ts` envuelve `<hlm-dialog>` + form, `*-detail.component.ts`
  no se emite. Composable `useAggregateShell` en `@aurora/lib/` para data-access.
- **FK selects (`webComponent.type: 'select' / 'multiple-select'`): ❌ rotos** — los partials de relationships
  todavía emiten Material Design legacy y los include paths apuntan a archivos inexistentes.
  Bug preexistente, no introducido por SPEC-08. **Bloqueante real para CRUDs con relaciones.**
  Resolución en SPEC-09 (siguiente).

**Problema principal pendiente:** completar dispatch + migración a Spartan de los componentes
relacionales (SPEC-09) para desbloquear CRUDs con FKs. El resto de la pipeline está estable.

---

## SPEC-01: Preservation Regions en el engine de generacion — ✅ COMPLETADO

**Estado:** Completo (archivado `2026-04-18-preservation-regions`). Scope v1 = sólo HTML; per-region hash tracking con fallback "preservar todo" para lockfiles legacy. El formato `#region AI-generated code` mencionado en SPEC-04 queda DESCARTADO en favor del canónico `AURORA:<NAME>-START/END`. El soporte de `/* */` para TS/JS/CSS queda para un change futuro.

**Prioridad:** P0 — bloquea todo lo demas
**Dependencias:** ninguna

### Objetivo

Permitir que ficheros generados contengan "zonas protegidas" (preservation
regions) cuyo contenido se preserva al regenerar. El hash de integridad debe
calcularse EXCLUYENDO el contenido de las zonas protegidas.

### Contexto

**Ficheros clave del engine actual:**

- `src/generator/engine/lock-file.ts` — `sha1()`, `isFileUnmodified()`,
  `findLockFile()`, `loadLockFiles()`, `saveLockFiles()`
- `src/generator/engine/file-writer.ts` — `writeFile()` renderiza template,
  formatea con Prettier, compara hash, escribe o crea `.origin`
- `src/generator/domain/model.ts` — `LockFile { integrity, path }`

**Flujo actual (file-writer.ts:116-173):**

1. Lee fichero existente en disco
2. Calcula `sha1(currentFile)`
3. Compara con `lockEntry.integrity`
4. Si coinciden: overwrite seguro. Si no: crea `.origin`

**Marcadores a soportar:**

```
// Frontend (HTML inline en template string):
<!-- #region AURORA:FORM-BODY-START -->
...contenido custom...
<!-- #endregion AURORA:FORM-BODY-END -->

// Backend (TypeScript):
/* #region AURORA:BUSINESS-LOGIC-START  */
...contenido custom...
/* #endregion AURORA:BUSINESS-LOGIC-END */
```

### Implementacion

#### 1. Nuevas funciones en `lock-file.ts`

```typescript
// Regex para detectar y extraer bloques protegidos
const PRESERVATION_PATTERNS = [
  // HTML
  /<!--\s*#region\s+AURORA:(\w[\w-]*)-START\s*-->[\s\S]*?<!--\s*#endregion\s+AURORA:\1-END\s*-->/g,
  // TS
  /\/\*\s*#region\s+AURORA:(\w[\w-]*)-START\s*\*\/[\s\S]*?\/\*\s*#endregion\s+AURORA:\1-END\s*\*\//g,
];

/**
 * Strip preservation regions from content before hashing.
 * Returns content with region bodies replaced by empty markers.
 */
export function stripPreservationRegions(content: string): string { ... }

/**
 * Extract preservation regions from existing file on disk.
 * Returns a Map<markerName, regionContent>.
 */
export function extractPreservationRegions(
  content: string
): Map<string, string> { ... }

/**
 * Merge newly generated content with preserved regions from disk.
 * Replaces empty/placeholder regions in newContent with
 * extracted regions from existingContent.
 */
export function mergePreservationRegions(
  newContent: string,
  existingContent: string,
): string { ... }

/**
 * Compute integrity hash EXCLUDING preservation region bodies.
 */
export function sha1WithPreservation(content: string): string {
  return sha1(stripPreservationRegions(content));
}
```

#### 2. Modificar `file-writer.ts` — funcion `handleExistingFile`

Cambiar el flujo de la linea 120-173:

```
ANTES:
  currentFileHash = sha1(currentFile)
  compara con lockEntry.integrity
  si coincide → overwrite
  si no → .origin

DESPUES:
  skeletonHash = sha1WithPreservation(currentFile)
  compara con lockEntry.integrity (que TAMBIEN se calcula sin regions)
  si coincide → mergePreservationRegions(newContent, currentFile) → write
  si no → .origin (pero incluyendo las regions preservadas en el .origin)
```

#### 3. Modificar calculo de integrity al guardar lockfile

En `file-writer.ts:94-101`, cambiar:

```typescript
// ANTES
ctx.result.lockFiles.push({
  integrity: `sha1:${sha1(contents)}`,
  path: posixPath,
});

// DESPUES
ctx.result.lockFiles.push({
  integrity: `sha1:${sha1WithPreservation(contents)}`,
  path: posixPath,
});
```

### Tests

- Fichero sin regions: comportamiento identico al actual
- Fichero con `<!-- AURORA:FORM-BODY-START -->...<!-- AURORA:FORM-BODY-END -->`:
  - Hash ignora contenido entre marcadores
  - Regeneracion preserva contenido custom
  - Skeleton modificado por usuario → `.origin` se genera con regions preservadas
- Fichero con `/* #region AI-generated code */.../* #endregion AI-generated code */`:
  - Mismos tests que HTML markers
- Multiples regions en un fichero
- Region vacia (solo marcadores sin contenido) → se preserva sin error

### Criterios de aceptacion

- [x] `sha1WithPreservation` produce hash identico para ficheros con distinto contenido en regions pero mismo skeleton
- [x] `mergePreservationRegions` inyecta regions del fichero existente en el nuevo
- [x] Regenerar un modulo NO destruye codigo entre marcadores
- [x] Ficheros sin marcadores funcionan exactamente igual que antes (backward compatible)
- [x] Tests unitarios para las 3 nuevas funciones (5 funciones finales: `stripPreservationRegions`, `extractPreservationRegions`, `hashRegionBodies`, `mergePreservationRegions`, `sha1WithPreservation`)

---

## SPEC-02: Storybook Component Catalog — ✅ COMPLETADO (scope morphed)

**Prioridad:** P1
**Dependencias:** ninguna (independiente de SPEC-01)
**Proyecto destino:** aurora-catalyst (NO aurora-catalyst-cli)
**Spec detallado:** archivado en `aurora-catalyst/openspec/changes/archive/2026-04-20-adopt-storybook-component-catalog/` — capability `component-catalog` activa
**Actualizado:** 2026-04-20 (segundo refactor: Storybook **runtime descartado**; stories quedan como documentación estructurada, consumidas por humanos en editor y por Claude vía `Glob` + `Read`)

### Objetivo

Catalogar los componentes reutilizables de `frontend/src/@aurora/components/**` con una unica fuente de verdad consumida simultaneamente por dos audiencias:

- **Humanos** — Storybook 10 UI (catalogo interactivo con variantes, theme toggle, Transloco)
- **Claude Code** — `*.stories.ts` via glob + Read (CSF3 es estaticamente introspectable)

Reemplaza el enfoque original de registry JSONC manual, descartado por drift entre codigo y catalogo, falta de enforcement tipado, y duplicacion con info derivable del propio componente.

### Decision arquitectonica: Camino C (sin MCP por ahora)

Investigacion del ecosistema MCP oficial de Storybook (`@storybook/mcp` standalone + `@storybook/addon-mcp`):

- Generacion de manifests es **React-only en v10.2**. Cita literal de los docs oficiales: _"Storybook's AI capabilities ... are currently only supported for React projects."_
- `@storybook/mcp` standalone es framework-agnostic en el server, pero requiere manifests JSON que ninguna herramienta genera hoy desde Angular.
- **Camino C adoptado**: instalar Storybook sin addon MCP. Claude consume `*.stories.ts` directamente via glob + Read. Cuando Angular sea soportado upstream — o cuando aurora-catalyst-cli emita `components.json` como escape hatch — el switch es aditivo, sin reescribir stories.

### Pilares tecnicos

- **Framework:** Storybook 10.x + `@storybook/angular` (soporte nativo Angular 21.2)
- **Testing:** `@storybook/addon-vitest` — cada story corre como smoke test sobre el Vitest 4 existente, sin infra paralela
- **Theming:** `@storybook/addon-themes` con `parentSelector: 'html'` para matchear el dark-mode de la app (`html.dark`)
- **Tailwind 4:** `@source "./src/**/*.stories.ts"` en el entry CSS para que utilities solo usadas en stories se generen
- **Providers:** `applicationConfig` decorator en `preview.ts` para Transloco (scope `default`), Router y spartan-ng primitives
- **Skill Claude:** `frontend/.claude/skills/component-catalog/` con protocolo de discovery + `STORIES.md` con convencion de autoria

### Convenciones

- **Co-located stories** — `foo.component.ts` al lado de `foo.stories.ts`. Nada de `stories/` tree centralizado
- **Title path convention** — `@aurora/<area>/<name>` (ej. `@aurora/components/data-table/column-toggle`)
- **CSF3 obligatorio** — `Meta<T>` default export + `StoryObj<T>` named exports
- **Composables via host component** — `useGraphqlList` y similares se catalogan con un host component minimo que los consume, quedando visibles en el Storybook UI igual que cualquier otro componente
- **Cero React en `dependencies`** — audit task explicito (`pnpm ls react` debe retornar vacio). `react-docgen` es devDep de tests del propio Storybook, no aterriza en runtime

### Orden de rollout

1. **Setup PR** (single commit) — deps + `.storybook/` + preview wiring + seed story del componente mas chico (`breadcrumb`)
2. **Rollout PRs** — stories para `data-table/*` (8 componentes) en tandas, prioridad por reuso
3. **Skill activation** — `component-catalog/SKILL.md` + entry en `frontend/CLAUDE.md` (puede landear con el Setup PR si aporta desde el dia 1)

### Criterios de aceptacion (nivel indice)

Tras el segundo pivote (2026-04-20), Storybook runtime quedó descartado por complejidad (no MCP oficial para Angular). El catálogo se consume estáticamente vía `Glob`+`Read` sobre `*.stories.ts`. Los criterios originales se actualizan así:

- [~] ~~`pnpm front:storybook` arranca en `:6006`~~ — **scope descartado**, no hay runtime
- [~] ~~`pnpm front:storybook:build` emite `storybook-static/`~~ — **scope descartado**
- [~] ~~`pnpm front:test` corre stories como tests~~ — **scope descartado** (stories son doc, no tests)
- [~] ~~Toggle light/dark en Storybook~~ — **scope descartado**
- [~] ~~Transloco pipes resuelven en stories~~ — **scope descartado** (stories no renderizan)
- [x] `frontend/package.json` `dependencies` sin React/Vue/Svelte (verificado)
- [x] Skill auto-invoca en prompts de composicion de UI con `@aurora/components` (skill `catalyst-component-catalog` activa)
- [x] Seed story — `frontend/src/@aurora/components/data-table/components/table-search.stories.ts` (patrón pionero del shim CSF3 local)
- [x] `frontend/src/@aurora/story.types.ts` shim CSF3 local — sin dependencia de `@storybook/angular`
- [x] Convención documentada en `frontend/.claude/skills/catalyst-component-story-composer/STORIES.md`
- [x] `parameters.aurora` metadata (`category` / `when` / `whenNot`) declarada como opcional pero recomendada

> Capability vigente: `aurora-catalyst/openspec/specs/component-catalog/spec.md`
> Cuando/si se reintroduzca Storybook como runtime, la migración es aditiva: borrar el shim y redirigir imports a `@storybook/angular`.

### Relacion con otras specs

- **SPEC-03b (Skill catalyst-data-layer)** — los composables y fetchers de `@aurora/modules/graphql/` se catalogan via host-component stories bajo SPEC-02. La skill de SPEC-03b cubre patrones de uso, no documentacion per-composable
- **SPEC-06 (Relationship Components)** — cada nuevo componente creado alli SIGUE la convencion de co-located story establecida aca. La dep es arquitectonica: SPEC-02 define el contrato, SPEC-06 lo cumple

---

## SPEC-03: Data-Layer (split en 03a + 03b) — ✅ COMPLETADO (ambos sub-specs)

**Estado:** Completo — ambas sub-specs archivadas. 03a (Query/Mutate Layer Separation) y 03b (Skill catalyst-data-layer) shipped el 2026-04-22. Dividida en dos specs por SRP tras el analisis de 2026-04-20.
La idea original ("skill que explique como consumir la capa de datos") destapó un
code smell estructural: los composables `useGraphqlX` mezclan la llamada al servidor
con estado de componente, y los resolvers los consumen "por accidente" porque hoy
solo dependen de `inject(Apollo)` + `signal()`. Cualquier refactor futuro que
añada `effect()` / `DestroyRef` / `afterNextRender()` a un composable rompería
silenciosamente los resolvers. Con el generador a punto de propagar el patron a
N modulos, arreglar la capa PRIMERO y documentar DESPUES es la decision.

**Proyecto destino:** aurora-catalyst (ambos)
**Proposals OpenSpec:** `aurora-catalyst/openspec/changes/{query-mutate-layer-separation, catalyst-data-layer-skill}`

---

### SPEC-03a · Query/Mutate Layer Separation — ✅ COMPLETADO

**Prioridad:** P1
**Dependencias:** ninguna
**Repo:** aurora-catalyst (+ aurora-catalyst-cli como downstream)
**Estado:** Completo (archivado `2026-04-22-query-mutate-layer-separation`, capability `graphql-data-access`)

#### Objetivo

Separar la capa de llamada al servidor (fetchers puros, `Observable<T>`) de la
capa de composables con estado (`useGraphqlX`, con signals). Refactor interno;
cero breaking change para los componentes consumidores.

#### Estructura resultante

```
frontend/src/@aurora/modules/graphql/
├── fetchers/                       ← NUEVO (capa pura, sin signals)
│   ├── query-paginated.ts          → queryPaginated<T>()
│   ├── query-by-id.ts              → queryById<T>()
│   ├── query-many.ts               → queryMany<T>()
│   ├── mutate-create.ts            → mutateCreate()
│   ├── mutate-update.ts            → mutateUpdate()
│   ├── mutate-delete-by-id.ts      → mutateDeleteById()
│   └── index.ts
└── composables/                    ← REFACTOR (API pública intacta)
    └── use-graphql-*.ts            → delegan internamente a fetchers
```

#### Mapa mental

- Carpeta `fetchers/` = "llamada al servidor" (rol técnico, como `fetch()` JS)
- Funciones `queryX / mutateX` = vocabulario GraphQL (query = read, mutate = write)
- Composables `useGraphqlX` = estado + consumo de llamadas (convencion Angular)

#### Migracion iam/tag

Los resolvers pasan a usar fetchers destructurando el config:

```typescript
// tag.resolvers.ts (post-SPEC-03a)
const { queryPagination, paginationKey, fields } = TAG_LIST_CONFIG;
return queryPaginated<IamTag>(queryPagination, paginationKey, fields, {
  query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) },
});
```

#### Impacto aurora-catalyst-cli (downstream)

En commit separado tras aplicar 03a, el template `*.resolvers.ts.eta` debe emitir
imports `queryPaginated` / `queryById` en vez de `useGraphqlPaginate` /
`useGraphqlFindById`, con el patron de destructuring del config.

#### Criterios de aceptacion

- [x] 6 fetchers puros en `@aurora/modules/graphql/fetchers/` (7 emitidos: `query-find-by-id`, `query-find`, `query-get`, `query-paginate`, `mutate-create`, `mutate-update`, `mutate-delete-by-id`)
- [x] 8 composables refactorizados delegando internamente a fetchers
- [x] iam/tag resolvers migrado con config destructurado
- [x] Cero signals creados en el codepath del resolver
- [x] API publica de composables intacta
- [x] `pnpm front:test` verde
- [x] Template `*.resolvers.ts.eta` del CLI actualizado (commit separado)

---

### SPEC-03b · Skill catalyst-data-layer — ✅ COMPLETADO

**Prioridad:** P1
**Dependencias:** SPEC-03a (la skill documenta el contrato ya limpio)
**Repo:** aurora-catalyst (frontend/.claude/skills/)
**Estado:** Completo (archivado `2026-04-22-catalyst-data-layer-skill`, capability `catalyst-data-layer-skill`)

#### Objetivo

Crear la skill que enseña a la IA como conectar componentes, resolvers, o codigo
ad-hoc a la capa de datos. La skill se diseña como **protocolo de discovery**
(no catalogo manual) para que no envejezca al añadir composables/fetchers nuevos.

#### Fichero a crear

`aurora-catalyst/frontend/.claude/skills/catalyst-data-layer/SKILL.md`
`aurora-catalyst/frontend/.claude/skills/catalyst-data-layer/references/known-patterns.md`

#### Contenido

1. **Jerarquia conceptual** — fetchers (pure) vs composables (stateful)
2. **Protocolo de discovery** — lee `composables/index.ts` y `fetchers/index.ts`;
   para cada export, abre el fichero para la signature. NO catalogo inline.
3. **Patron list** — componente con fachada `useGraphqlList` + `useDataTable`
4. **Patron detail** — componente con `useGraphqlDetail` + `pickModel` + `signalForm`
5. **Patron resolver** — `ResolveFn` con fetchers + config destructurado +
   `buildSortOrder([])` para order por defecto
6. **Escape hatch** — `inject(Apollo)` directo (seccion breve, 1% de casos)
7. **Anti-patrones**:
   - NO `HttpClient` (usar Apollo)
   - NO `BehaviorSubject` (usar signals)
   - USAR `Operator.iLike` del `@aurorajs.dev/core-common`
     (NO strings literales como `'[iLike]'`)
8. **Referencia cruzada** a `catalyst-data-table-management` para
   `buildSearchWhere / buildFilterWhere / buildSortOrder` en contexto tabla

#### Registro

- Entrada en `frontend/CLAUDE.md` bajo "Skills (Auto-invoke based on context)"
- `.claude/skills/REGISTRY.md` regenerado via `catalyst-update-skill-registry`

#### Criterios de aceptacion

- [x] Skill en `frontend/.claude/skills/catalyst-data-layer/`
- [x] Protocolo de discovery (no catalogo manual)
- [x] 5 patrones cubiertos: list, detail, resolver, escape hatch, anti-patterns
- [x] Ejemplos anclados en `iam/tag` dentro de `references/known-patterns.md`
- [x] Referencia cruzada a `catalyst-data-table-management` para los builders
- [x] Registrada en `frontend/CLAUDE.md` y `.claude/skills/REGISTRY.md`

---

## SPEC-04: Port skill aurora-development al backend de catalyst — ✅ COMPLETADO (scope descompuesto)

**Prioridad:** P2
**Dependencias:** ninguna
**Proyecto destino:** aurora-catalyst (backend/.claude/skills/)
**Estado:** Completo. En vez de un único port de la skill monolítica `aurora-development`, el backend se decompuso en 4 skills independientes + 2 skills pre-existentes. Todas archivadas entre 2026-04-22 y 2026-04-23.

### Objetivo

Portar la skill `aurora-development` del proyecto viejo
(`aurora/backend/.claude/skills/aurora-development/`) adaptandola al modelo
simplificado de aurora-catalyst (handlers @Injectable con main() en vez de
CQRS CommandHandler con execute()).

### Contexto

**Skill vieja (5 ficheros):**

- `SKILL.md` — entry point con decision trees y reglas
- `handlers.md` — ejemplos de Command/Query handlers
- `nestjs-components.md` — Guards, Interceptors, Pipes, Decorators
- `patterns.md` — Validation, caching, exception filters, custom operations
- `testing.md` — Unit tests
- `value-objects.md` — Value Object rules

**Diferencias clave entre aurora viejo y catalyst:**

| Concepto          | Aurora viejo                             | Aurora Catalyst                       |
| ----------------- | ---------------------------------------- | ------------------------------------- |
| Handler class     | `@CommandHandler` + `ICommandHandler`    | `@Injectable()`                       |
| Entry method      | `execute(command)`                       | `main(payload, handlerMeta?)`         |
| Command dispatch  | `commandBus.dispatch(new XCommand(...))` | Llamada directa al handler            |
| Schema validation | Manual en execute()                      | `@ApplySchema(FieldSchema)` decorator |
| Event emission    | `aggregate.commit()`                     | `@EmitEvent('event.name')` decorator  |
| Services          | Persistence + events + factory           | Persistence only (thin)               |

### Que portar y adaptar

1. **Decision tree "donde va la logica"** — ADAPTAR: handler.main() es el
   equivalente de execute(). Services siguen siendo persistence-only.

2. **Marcadores de codigo custom** — MANTENER tal cual:

   ```typescript
   /* #region AI-generated code */
   // business logic
   /* #endregion AI-generated code */
   ```

3. **Handler examples** — REESCRIBIR con el modelo nuevo:

   ```typescript
   @Injectable()
   export class IamCreateTagHandler {
     constructor(
       private readonly createService: IamCreateTagService,
       private readonly findByIdService: IamFindTagByIdService,
       private readonly repository: IamITagRepository, // si necesita validaciones
     ) {}

     @EmitEvent('iam.tag.created')
     @ApplySchema(IamTagFieldSchema)
     async main(
       payload: IamCreateTagInput,
       handlerMeta?: HandlerMeta,
     ): Promise<IamTag> {
       /* #region AI-generated code */
       // Pre-create validation example:
       // const existing = await this.repository.find({ ... });
       // if (existing) throw new ConflictException('...');
       /* #endregion AI-generated code */

       await this.createService.main(payload, handlerMeta);
       return await this.findByIdService.main(payload.id, {}, handlerMeta);
     }
   }
   ```

4. **NestJS components** — MANTENER: Guards, Interceptors, Pipes son iguales.

5. **Testing** — ADAPTAR a modelo sin CQRS.

6. **Value Objects** — EVALUAR si aplica al modelo nuevo (catalyst usa
   FieldSchema en vez de VOs).

### Criterios de aceptacion

- [~] ~~Skill única en `backend/.claude/skills/aurora-development/`~~ — **scope cambiado**: decomposición en 4 skills (ver memoria `project_backend_skills_decomposition`)
- [x] Modelo de handler de catalyst (no CQRS) en todos los ejemplos — vía `catalyst-handler-composer` (archivado `2026-04-22-catalyst-handler-composer-skill`)
- [x] Decision trees actualizados — distribuidos entre las 4 skills según contexto
- [x] Marcadores de preservation region documentados — cubiertos por `preservation-regions` capability (SPEC-01)
- [x] `catalyst-handler-composer` — handlers + additionalApis (archivado)
- [x] `catalyst-field-schema` — `@ApplySchema`/`@Format`/`@Sanitize` + `QueryStatement` + `Operator` (archivado `2026-04-23-catalyst-field-schema`)
- [x] `catalyst-nestjs-primitives` — guards / interceptors / pipes / filters (archivado `2026-04-23-catalyst-nestjs-primitives`)
- [x] `catalyst-backend-testing` — unit + e2e + seeds (archivado `2026-04-23-catalyst-backend-testing`)
- [x] `catalyst-project-structure` — layout del backend (pre-existente)
- [x] `catalyst-review-module` — auditoría de módulos (pre-existente)

---

## SPEC-05: Extension del YAML front metadata — 🟡 PARCIAL (scope redistribuido)

**Prioridad:** P2
**Dependencias:** SPEC-01 (preservation regions necesarias para `formMode: composed`)
**Estado:** Parcial con scope redistribuido tras SPEC-08 (archivado 2026-04-25).
- **Shipped:** `front.detailMode` como hint de grid tier, `webComponent.isDetailHidden` (per-property), `webComponent.group`.
- **Absorbido por SPEC-08 ✅:** `detailMode: 'dialog'` como variant real de componente (no hint).
- **Rechazado en SPEC-08:** `formMode: 'composed' | 'generated'` — el preservation region `AURORA:FORM-FIELDS-START/END` ya cubre el caso "form custom" byte-a-byte. Un flag de schema duplicaba el mecanismo sin añadir capacidad. Decisión documentada en `archive/2026-04-25-spec-08-.../design.md` Decision 2.
- **Queda pendiente independiente:** `moduleType: 'crud' | 'custom'`, tabs (`webComponent.tab` / `front.groups[].asTab`).
- **Rechazado por alternativa landed:** `front.hideInDetail` module-level (en su lugar `webComponent.isDetailHidden` per-property); `front.groups` module-level (en su lugar `webComponent.group` per-property).

### Objetivo

Extender el tipo `ModuleDefinitionSchema.front` en el modelo del CLI para soportar
hints de UX que guien tanto a los templates como a la IA.

### Ficheros a modificar

**`src/generator/domain/model.ts`** — interface `ModuleDefinitionSchema.front`:

```typescript
front?: {
  // Existentes
  gender?: Gender;
  outlineFontSetIcon?: string;
  outlineIcon?: string;
  solidFontSetIcon?: string;
  solidIcon?: string;

  // Nuevos
  /** Modo de detalle: pagina completa o dialog */
  detailMode?: 'dialog' | 'page';

  /** Modo de formulario: generado por template o compuesto por IA */
  formMode?: 'composed' | 'generated';

  /** Campos a ocultar en el detalle (ademas de los ocultos por convencion) */
  hideInDetail?: string[];

  /** Agrupacion de campos con soporte de tabs */
  groups?: Array<{
    name: string;
    fields: string[];
    asTab?: boolean;
  }>;

  /** Icono del modulo en la libreria especificada */
  iconModule?: string;
};
```

**Nuevo type en model.ts:**

```typescript
export type ModuleType = 'crud' | 'custom';
```

**Anadir `moduleType` a `ModuleDefinitionSchema`:**

```typescript
export interface ModuleDefinitionSchema {
  // ... existentes ...
  moduleType?: ModuleType;
}
```

**`src/generator/domain/config.ts`** — valores por defecto:

```typescript
// Campos ocultos por convencion (no requieren declaracion en YAML)
export const DEFAULT_HIDDEN_DETAIL_FIELDS = [
  'rowId',
  'createdAt',
  'updatedAt',
  'deletedAt',
];
```

### Cambios en templates

**`form-body.eta`** — respetar `hideInDetail`:

```javascript
// En la seccion de filtrado de campos (linea 76):
if (!it.predicates.isAllowProperty(...)) continue;
if (field.type === it.propertyType.ID) continue;
// NUEVO: respetar hideInDetail
const hideList = [...(it.schema.front?.hideInDetail ?? []), ...DEFAULT_HIDDEN];
if (hideList.includes(field.name)) continue;
```

**`detail.component.ts.eta`** — respetar `formMode`:

```javascript
// Si formMode === 'composed', generar marcadores vacios en vez del include
if (it.schema.front?.formMode === 'composed') {
  // render: <!-- AURORA:FORM-BODY-START -->\n<!-- AURORA:FORM-BODY-END -->
} else {
  // render: include('/partials/form/form-body', it)  (comportamiento actual)
}
```

### YAML de ejemplo

```yaml
front:
  detailMode: dialog
  formMode: generated # default — template genera el form body
  gender: feminine
  outlineIcon: lucideTag
  hideInDetail: [rowId]
  groups:
    - name: basic
      fields: [name, description]
    - name: settings
      fields: [isActive, priority]
      asTab: true
```

### Criterios de aceptacion

- [x] `ModuleDefinitionSchema` acepta `front.detailMode` y `webComponent.isDetailHidden` sin romper schemas existentes
- [x] YAMLs existentes (sin los campos nuevos) siguen funcionando identico
- [✗ rechazado en SPEC-08] `formMode: composed` genera marcadores vacios — el preservation region ya cubre el caso, flag descartado
- [✗ rechazado en SPEC-08] `formMode: generated` (o ausencia) mantiene comportamiento actual — N/A, el flag no existe
- [x] `isDetailHidden` (per-property, en `webComponent`) filtra campos en form-body.eta — alternativa landed al `hideInDetail` module-level original
- [ ] `moduleType: custom` es reconocido (aunque la logica que lo usa sea de otra spec)
- [x] `webComponent.group` agrupa campos en `form-body.eta` — alternativa landed al `front.groups` module-level original
- [x] `front.detailMode: 'dialog' | 'view'` condiciona grid tier en `form-body.eta` (density hint)
- [x → SPEC-08 ✅] `front.detailMode: 'dialog'` como variant real: dialog embebido en list, NO emite detail component (shipped en SPEC-08, archivado 2026-04-25)
- [ ] Tabs: `webComponent.tab` per-property o `front.groups[].asTab` module-level (nada shipped; la skill `catalyst-form-composer-auditor` los referencia prematuramente)

---

## SPEC-06: Relationship components en @aurora/ — ✅ COMPLETADO (implementación)

**Prioridad:** P2
**Dependencias:** SPEC-02 (convención stories co-located — cumplida), SPEC-03b (skill catalyst-data-layer — archivada)
**Proyecto destino:** aurora-catalyst (frontend/)
**Estado:** Implementación completa en change activo `add-relationship-components` (aurora-catalyst/openspec/changes/). Pendiente archive tras merge. Adopción en generador queda para SPEC-08 + SPEC-09.

### Objetivo

Crear componentes Angular reutilizables para representar relaciones entre
entidades en formularios. Son los equivalentes modernos (Angular 21 + spartan-ng +
signals) de los componentes del aurora viejo (Angular 19 + Angular Material).

### Componentes a crear

| Componente                     | Caso de uso                                               | webComponent.type en YAML       |
| ------------------------------ | --------------------------------------------------------- | ------------------------------- |
| `aurora-select-element`        | Many-to-one con dropdown (< 50 opciones)                  | `select`                        |
| `aurora-async-search`          | Many-to-one con busqueda async (> 50 opciones)            | `async-search-select`           |
| `aurora-grid-select-multiple`  | Many-to-many con tabla seleccionable                      | `grid-select-multiple-elements` |
| `aurora-grid-elements-manager` | one-to-many con CRUD anidado para pivots con campos extra | `grid-elements-manager`         |

### Patron funcional (referencia del viejo aurora)

**async-search del viejo:** BehaviorSubject + debounce + switchMap + Apollo query.
**async-search nuevo:** signal + computed + effect con debounce + Apollo query.

### Interface comun

Todos los componentes deben aceptar:

```typescript
interface RelationshipComponentInputs {
  // El FormControl que controla el valor seleccionado
  control: FormControl<string | string[]>;
  // Configuracion de la relacion (derivada del YAML)
  relationship: {
    aggregateName: string;
    modulePath: string;
    type: RelationshipType;
    // Query GraphQL para cargar opciones
    optionsQuery: DocumentNode;
    // Campo a mostrar como label
    displayField: string;
    // Campo usado como value
    valueField: string;
  };
  // Label para el campo
  label?: string;
  // Si es requerido
  required?: boolean;
}
```

### Ubicacion

```
aurora-catalyst/frontend/src/@aurora/components/relationships/
  aurora-select-element/
  aurora-async-search/
  aurora-grid-select-multiple/
  aurora-grid-elements-manager/
```

### Criterios de aceptacion

- [x] Cada componente es standalone, usa signals (no BehaviorSubjects)
- [x] Cada componente usa spartan-ng (Helm + Brain) para UI
- [x] Cada componente tiene su `*.stories.ts` co-located siguiendo la convencion de SPEC-02
- [~] Se puede usar dentro del form-body generado por template O dentro de una composicion IA — **parcial**: composicion IA funciona ya (skill `catalyst-form-composer-auditor`); adopción en `form-body.eta` pendiente en SPEC-09
- [x] Al menos `grid-select-element` tiene test unitario (9 casos; el ROADMAP decía `aurora-select-element` — el slug final tras alineación legacy es `grid-select-element`). **Bonus**: async-select-search (7), grid-select-multiple-elements (10), grid-elements-manager (11) también tienen spec — 37 test cases totales

---

## SPEC-07: formatRecord recursivo para relaciones via include — ✅ COMPLETADO

**Prioridad:** P0 — Seguridad (exposicion de datos sensibles)
**Estado:** Completo. Requiere `@aurorajs.dev/core-back@>=1.1.0` + regeneracion
del codigo con `catalyst generate` tras el upgrade del CLI.
**Proyectos implicados:** `@aurorajs.dev/core-back` (upstream) y
`aurora-catalyst-cli` (codegen).

### Resolucion

El fix requirio dos changes coordinados:

1. **Upstream — `@aurorajs.dev/core-back@1.1.0`** (capability
   `schema-pipeline`, change `recursive-schema-pipeline`, archivado
   2026-04-24): extiende `formatRecord()` y `sanitizeRecord()` para recursar
   por las relaciones cargadas via `QueryStatement.include`. El contrato
   `FieldSchema` pasa a ser una union discriminada: `scalar | relation`. La
   variante `relation` lleva `{ type: 'relation', cardinality, target }` con
   `target` como thunk lazy para romper ciclos de import.

2. **CLI — `aurora-catalyst-cli`** (change `emit-relation-field-schema-entries`):
   el generador de `*.field-schema.ts` emite las entries `relation`
   derivadas del bloque `relationship` del YAML. Dual emission para FK
   escalares (many-to-one y one-to-one owning-side), single emission para
   properties con `type: 'relationship'` (one-to-one inverse, one-to-many,
   many-to-many). El pivot se omite en el padre. Ver
   `openspec/changes/archive/<fecha>-emit-relation-field-schema-entries/`.

Tras el upgrade del CLI y la regeneracion, un `findByIdService.main` con
`include: [{ association: 'user' }]` sobre un `IamAccount` devuelve
`result.user.password === undefined` — el pipeline recursa y aplica el
`PasswordTypeHandler.format` al nivel anidado.

### Criterios de aceptacion cumplidos

- [x] `formatRecord` / `sanitizeRecord` recursan en sub-trees usando el
      schema target resuelto via thunk.
- [x] `PasswordTypeHandler.format` aplica a `result.<relation>.password` y
      devuelve `undefined` en los niveles anidados.
- [x] Retrocompatible: queries sin `include` y schemas sin entries `relation`
      siguen funcionando identico (el pipeline solo recursa cuando el schema
      declara la variante `relation`).
- [x] Tests unitarios cubren todas las cardinalidades validas, los YAML
      invalidos, colision de nombres, pivot ignorado, dedup de imports.

---

## SPEC-08: Form component extraction + detailMode dialog — ✅ COMPLETADO (con caveat conocido)

**Prioridad:** P2
**Dependencias:** ninguna
**Proyecto destino:** `aurora-catalyst-cli` + `aurora-catalyst/frontend` (composable)
**Estado:** Completo (archivado `2026-04-25-spec-08-form-extraction-detail-mode`, capability `frontend-module-generator`).
**Scope ajustado durante apply:**
- `formMode` **descartado**: el preservation region `AURORA:FORM-FIELDS-START/END` ya cubre formularios 100% custom byte-a-byte. Añadir un flag de schema duplicaba el mecanismo. Matriz pasa de 2×2 a **1×2** (solo `detailMode`).
- **Routes fuera de scope**: las rutas las genera un codewriter `ts-morph`, no `.eta`. Adaptar el codewriter a `detailMode` queda como follow-up change.
**Caveat conocido (SPEC-09):** FK selects (`webComponent.type: 'select' | 'multiple-select'`) siguen renderizando markup Material legacy. Bug preexistente — no introducido por SPEC-08; documentado en `CLAUDE.md`.

### Lo que entregó

1. **Extracción:** nuevo template `*-form.component.ts.eta` standalone, dumb, signal-based
   (`input()` / `output()` + `input.required<'new' | 'edit'>()` para `mode`). El form
   no posee chrome ni mutations — solo `<form [formGroup]>` + fields + región preservable.
2. **detailMode: 'dialog'** real: el `front.handler.ts::generateModuleFiles` inyecta
   el path del detail component a `excludedFiles` cuando `detailMode === 'dialog'`,
   reusando la infra de exclusion existente. El `*-list.component.ts.eta` ramifica
   sobre `isDialog`: signals `dialogOpen/Mode/Initial`, `<hlm-dialog>` wrapper con
   bindings Spartan reales (`[state]`/`(closed)`), include del partial nuevo
   `dialog-chrome.eta`, `requestEdit(row)` async que llama `shell.fetchForEdit(row.id)`.
3. **Partials chrome:** `card-chrome.eta` (view) y `dialog-chrome.eta` (dialog) extraen
   el envoltorio (toolbar, hlmCard / hlm-dialog-content + header + footer) reusando
   el mismo `<au-<mod>-form #form />` con template-ref `f.submit()`.
4. **Composable runtime** `useAggregateShell` en `aurora-catalyst/frontend/src/@aurora/lib/`:
   wrapper de `useGraphqlDetail + useGraphqlList`. Surface: `fetchForEdit(id)`,
   `save(value, mode)`, `setInitial(v)`, `initial: Signal<T|null>`, `loading`, `error`.
   Consumido idénticamente por detail shell (view) y list shell (dialog).
5. **list-actions-cell** refactor: dumb cell con `onRequestEdit` callback en lugar de
   `Router.navigate` directo. El list shell decide qué hacer (navigate en view,
   `fetchForEdit + open dialog` en dialog).
6. **Imports condicionales** en el form template: `ValidationMessagePipe`,
   `HlmFieldImports`, `HlmInputImports`, `HlmLabelImports` se incluyen solo si
   hay fields que los usen — pivot tables (`permission-role`) emiten imports mínimos
   sin warnings NG8113.
7. **Schema:** `front.detailMode: 'view' | 'dialog'` con validación en
   `validateFrontBlock`, default en `addDefaults`, strip en `stripDefaults`. Sigue
   el patrón de `front.gender`. Constante `DETAIL_MODE` en `config.ts`.
8. **Preservation region** `AURORA:FORM-FIELDS-START/END` movida de detail → form.

### Matriz de emisión final (1×2)

| `detailMode` | `*-form.component.ts` | `*-detail.component.ts` | `*-list.component.ts` |
| --- | --- | --- | --- |
| `view` (default) | ✅ emite (fields populados) | ✅ thin shell + `<au-<mod>-form/>` via `card-chrome.eta` | standalone |
| `dialog` | ✅ emite | ❌ skip via `excludedFiles` | con `<hlm-dialog>` + `dialog-chrome.eta` |

### Criterios de aceptacion

- [x] `*-form.component.ts` emitido en TODOS los módulos (la región preservable cubre el caso custom)
- [x] Contract: `input<T|null>(initial)` + `input.required<'new'|'edit'>(mode)` + `output<T>(save)` + `output<void>(cancel)` + `submit()` público
- [x] `detailMode: 'view'` (default) → emite `*-detail.component.ts` con `<au-<mod>-form />` via `card-chrome.eta`
- [x] `detailMode: 'dialog'` → NO emite `*-detail.component.ts` (excluido en `front.handler.ts`)
- [x] `detailMode: 'dialog'` → `*-list.component.ts` embebe `<hlm-dialog>` + dialog-chrome con handlers open/close + `fetchForEdit` antes de abrir edit
- [→ follow-up] `*.routes.ts.eta` view→`/new`+`/:id/edit`, dialog→`/` — fuera de scope (codewriter ts-morph)
- [x] Preservation region vive en `*-form.component.ts` (movida de detail)
- [x] Regresion zero: módulos sin `detailMode` (o `view`) producen comportamiento runtime idéntico al pre-SPEC-08
- [x] `useAggregateShell` publicado en `@aurora/lib/` con tests (mismo patrón que `use-graphql-detail.spec.ts`)
- [x] Smoke parcial: iam/permission verificado — dialog encapsula correctamente. **FK dropdown bloqueado por preexistente, deferred a SPEC-09.**

---

## SPEC-09: Dispatch de webComponent.types relacionales en form-body.eta

**Prioridad:** P1 (smoke test SPEC-08 destapó que `select` y `multiple-select` también están rotos hoy — el bug es mayor de lo que parecía)
**Dependencias:** SPEC-06 (los 4 componentes `@aurora/components/*` existen ✅),
                    SPEC-08 (el manager embebe `*-form.component.ts` del child ✅)
**Proyecto destino:** `aurora-catalyst-cli` + `aurora-catalyst/frontend` (skill)

### Objetivo

Completar el dispatch en `form-body.eta` para emitir los componentes
relacionales del SPEC-06 cuando el YAML declare el `webComponent.type`
correspondiente. **SPEC-09 hereda dos bugs preexistentes destapados durante el smoke test de SPEC-08:**

1. **Filter prematuro de `type: 'id'`** en `form-body.eta:77` (`if (field.type === ID) continue;`)
   descarta FK fields antes del dispatch por `webComponent.type`. Un campo `boundedContextId`
   declarado como `type: id` + `relationship: many-to-one` + `webComponent.type: select`
   nunca llega al partial. **Fix:** relajar el filter para aceptar `id` con `webComponent`.

2. **Include paths inexistentes:** `form-body.eta` incluye `/partials/relationships/select-field`
   y `/partials/relationships/multiple-select-field`. Esos partials NO existen en el árbol
   migrado a Spartan — los archivos shipped son `select-web-component.eta` /
   `multiple-select-web-component.eta`, **todavía con markup Material Design**
   (`<mat-form-field>`, `<mat-select>`, `<mat-option>`, `<mat-error>`).

Hoy `form-body.eta` aparenta dispatchear `select` y `multiple-select` pero el include falla
silenciosamente o emite Material legacy en módulos generados con FK. El resto de tipos
(async-search-select, grid-select-element, grid-select-multiple-elements, grid-elements-manager)
no se emiten aunque el YAML los declare.

### Trabajo en dos frentes

**CLI — fixes preexistentes + nuevos partials:**

- **Fix 1 — id filter:** en `form-body.eta:77` cambiar `if (field.type === ID) continue` por
  `if (field.type === ID && !field.webComponent) continue`. Permite que FK ids con
  `webComponent.type` lleguen al dispatch.
- **Fix 2 — include paths + migración Spartan:** crear `partials/relationships/select-field.eta`
  y `partials/relationships/multiple-select-field.eta` con markup Spartan
  (`<hlm-select>` + `<brn-select>` + `<hlm-option>`) reemplazando el Material legacy
  de los `*-web-component.eta`. Los archivos legacy se borran o se mantienen como
  referencia hasta confirmar que ningún consumer los referencia.
- **Nuevos partials para SPEC-06:**
  - `webComponent.type: async-search-select` → `partials/relationships/async-search-select-field.eta`
    que emite `<aurora-async-select-search ...>` + wiring del fetcher externo
    (el consumer pone el `useGraphqlPaginate(...)` + `searchChange`)
  - `webComponent.type: grid-select-element` → `partials/relationships/grid-select-element-field.eta`
  - `webComponent.type: grid-select-multiple-elements` → `partials/relationships/grid-select-multiple-elements-field.eta`
  - `webComponent.type: grid-elements-manager` → `partials/relationships/grid-elements-manager-field.eta`
    que ademas embebe el `*-form.component.ts` del child dentro de un `hlm-dialog`
    (SPEC-08 lo deja standalone y embebible — esto ya está disponible)

**Form template imports condicionales:**
- El form template ya filtra fields con `webComponent.type` de `select`/`multiple-select`
  por separado (no contribuyen a `HlmFieldImports`/`HlmInputImports`/etc.). Cuando se
  añadan los nuevos types al dispatch, hay que extender la matriz de imports condicionales
  del form template para que reconozca cada uno y traiga sus dependencias correctas.

**Skill `catalyst-form-composer-auditor`:**
- Actualizar `references/catalyst-detail-form-rules.md` con reglas de col-span
  para los 4 nuevos types, dispatch esperado, y ejemplos de emision
- Permite que el modo COMPOSE de la skill los reconozca y los emita en forms
  custom (no generados desde YAML)

### Criterios de aceptacion

- [ ] **Fix preexistente 1:** filter de `type: id` relajado para FK con `webComponent`
- [ ] **Fix preexistente 2:** `select-field.eta` y `multiple-select-field.eta` creados con markup Spartan; FK dropdowns funcionan en iam/permission tras regenerar
- [ ] Cada tipo nuevo tiene su partial en `partials/relationships/*-field.eta`
- [ ] Form template extiende sus imports condicionales para reconocer los 6 tipos relacionales (`select`, `multiple-select` + 4 nuevos)
- [ ] Tests de integracion: YAMLs reales de cliter (iam, kitchen-sink, business-partner-portal)
      regeneran output valido que incluye los componentes en los sitios correctos
- [ ] Ruleset de skill incluye entradas para los 6 types con su col-span rule y
      ejemplo de emision
- [ ] Modo COMPOSE de la skill emite correctamente un form custom que incluye al menos
      uno de cada type
- [ ] Modo AUDIT de la skill detecta violaciones en los nuevos types (dispatch
      incorrecto, col-span mismatch, etc.)
- [ ] Smoke test: regenerar iam/permission con `boundedContextId` (FK select) renderiza el dropdown

---

## Orden de ejecucion recomendado

```
SPEC-07 (formatRecord recursivo) ─── ✅ COMPLETADO (core-back@1.1.0 + CLI)

SPEC-01 (Preservation Regions)  ✅ ──┐
                                      ├──→ SPEC-05 (YAML Extension) 🟡 parcial
SPEC-02 (Storybook Catalog)     ✅ ──┤
                                      │
SPEC-03a (Query/Mutate Layer) ✅ ──→ SPEC-03b (Data-Layer Skill) ✅ ──┼──→ SPEC-06 ✅ ──→ SPEC-08 ✅ ──→ SPEC-09
                                                                       │   (comps)      (form comp)   (dispatch FK)
SPEC-04 (Backend skills decomposition) ✅ ── independiente
```

**Fase 0 (seguridad):** SPEC-07 — ✅ resuelto
**Fase 1 (base):** SPEC-01 + SPEC-02 + SPEC-03a — ✅ resueltos
**Fase 2 (documentacion y extension):** SPEC-03b ✅ + SPEC-04 ✅ + SPEC-05 🟡 parcial
**Fase 3 (componentes relacionales):** SPEC-06 — ✅
**Fase 4 (adopcion del generador):** SPEC-08 ✅ (form extraction + dialog mode) → SPEC-09 (dispatch FK + skill update) — siguiente

**Follow-ups menores fuera de fases:**
- Codewriter `ts-morph` para emitir rutas según `detailMode` (view → `/new` + `/:id/edit`; dialog → solo `/`). SPEC-08 dejó el contrato documentado en `frontend-module-generator/spec.md` como referencia para este change.
- Fix preexistente de `ng test` en `aurora-catalyst/frontend` (config `angular.json` rota — `Configuration 'development' for target 'build' in project 'frontend' is not set`). Bloquea ejecución de specs ya escritos en el repo.
- **SPEC-10: Nested writes en `@aurorajs.dev/core-back`** — espejo de SPEC-07 (que cubrió lecturas con `formatRecord` recursivo) pero para escrituras. Bloqueante para `grid-elements-manager` con CRUD anidado en frontend (de ahí su deferral en SPEC-09). El change vive en `aurora-core-back`, no en `aurora-catalyst-cli`.

  **Estado actual (verificado 2026-04-25):** `aurora-core-back/src/infrastructure/persistence/sequelize/repositories/sequelize-catalyst.repository.ts` líneas 493 y 537 — los métodos `updateById` y `update` solo invocan `Sequelize Model.update(payload, options)` directo. Sequelize ignora arrays de hijos en `payload` salvo que se use `setAssociation` / `addAssociation` manualmente o `Model.upsert` con `include`. Hoy un payload `{ id: '...', lines: [...] }` aplica el `id` a la fila padre y descarta `lines`.

  **Casos concretos a cubrir:**

  1. **One-to-many con CRUD anidado.** Aggregate `Invoice` con `lines: InvoiceLine[]`. El frontend envía:
     ```json
     {
       "id": "inv-123",
       "customerId": "cust-456",
       "lines": [
         { "id": "line-1", "product": "A", "qty": 2 },     ← UPDATE existing
         { "product": "B", "qty": 5 },                      ← CREATE new (no id)
         { "id": "line-3", "_deleted": true }               ← DELETE
       ]
     }
     ```
     El handler debe diffear contra DB e ejecutar create/update/delete en cascada dentro de **una sola transacción**.

  2. **Many-to-many con replace de pivots.** Aggregate `Role` con `permissions: Permission[]`. El frontend envía un array de `permissions[].id` que reemplaza la lista actual de pivots `RolePermission`:
     ```json
     {
       "id": "role-1",
       "permissionIds": ["perm-1", "perm-3", "perm-5"]
     }
     ```
     El handler hace diff: `delete` los pivots cuyas FKs no aparezcan, `create` los que aparezcan y no existan. Caso ya semi-cubierto hoy en algunos handlers concretos pero no como capability core-back.

  3. **One-to-one nested replace.** Aggregate `User` con `profile: Profile` (composición fuerte). El frontend envía un `profile` completo que reemplaza el actual.

  **No cubre:**
  - Recursión arbitraria (3+ niveles): scope inicial = 1 nivel de profundidad.
  - Soft-delete de hijos: si el aggregate hijo tiene `deletedAt`, la decisión soft vs hard delete sigue siendo del schema, no del pipeline.

  **Pregunta arquitectónica abierta para el frontend** (a decidir al landar SPEC-10):
  el componente `aurora-grid-elements-manager` (SPEC-06) está hoy diseñado event-driven —
  emite `(addRequested)` / `(editRequested)` y delega la apertura del dialog del child form
  al host. Alternativa: manager auto-contenido que reciba el child form vía
  `[childFormComponent]: Type<*>` (`*ngComponentOutlet`) o vía content projection
  (`<ng-template auGridChildForm>`). El enfoque event-driven dispersa state en el padre
  (signals `lineDialogOpen`, `lineMode`, `lineInitial`, métodos `openLineForm` /
  `onLineSave`); el enfoque encapsulado lo concentra en el manager. La decisión
  condiciona el partial del CLI (`grid-elements-manager.eta`) y se posterga hasta tener
  backend ready y un caso de uso real para validar cuál sufre menos al evolucionar.

  **API esperada (a precisar al proponer):**
  - El `FieldSchema.relation` (introducido en SPEC-07 para reads) extiende su `type: 'relation'` con un flag `cascadeWrite?: boolean` o similar. Solo las relaciones marcadas escriben en cascada.
  - El repositorio detecta `cascadeWrite` y aplica el diff dentro de la misma transacción del padre.

- **SPEC-11: Sync de `catalyst-form-composer-auditor` con SPEC-09 dispatch.**
  La skill (en `aurora-catalyst/frontend/.claude/skills/catalyst-form-composer-auditor/`) ya referencia los 6 `webComponent.types` relacionales prematuramente — mencionados en `references/catalyst-detail-form-rules.md` aunque el dispatch no los emitía. Cuando SPEC-09 aterrice los partials Spartan, hay que actualizar la skill: ruleset con col-span por type, dispatch esperado, ejemplos de emisión, y modos COMPOSE / AUDIT que reconozcan los 6 types. Split en su propio change para que SPEC-09 (CLI) y SPEC-11 (skill) no se mezclen en revisión.

---

## Fuera de scope (decisiones tomadas)

- **No extender YAML para data layer de modulos custom** — la capa de datos de
  modulos complejos es TypeScript a mano (o por IA), usando composables de @aurora/.
  Intentar expresar waterfalls y filtros condicionales en YAML crea un DSL que
  es peor que TypeScript.

- **No hacer que el CLI invoque IA** — Claude Code usa subscripcion, no API key.
  El flujo es: Claude Code invoca al CLI como herramienta, no al reves.

- **No sofisticar mas los templates del frontend** — el form-body.eta con adaptive
  grid + dispatch por tipo + partials ya cubre el 15% de pantallas CRUD puras.
  El ROI de mas sofisticacion es negativo.
