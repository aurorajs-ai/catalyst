# Aurora Catalyst — Roadmap de implementacion

> Generado el 2026-04-16 a partir del analisis cross-project de los 5 proyectos Aurora.
> Cada spec incluye contexto suficiente para ser implementada con IA (Claude Code).

---

## Estado actual

El CLI genera codigo determinista para backend (maduro, ~90 templates) y frontend
(funcional para CRUDs simples sin relaciones). El sistema de hash/lock detecta
ficheros modificados por el usuario y evita sobreescrituras.

**Problema principal:** no existe un mecanismo para que el CLI regenere ficheros
que contienen zonas de codigo custom (escritas por IA o desarrollador) sin
destruirlas. Esto bloquea la convivencia entre generacion determinista y
personalizacion.

---

## SPEC-01: Preservation Regions en el engine de generacion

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

- [ ] `sha1WithPreservation` produce hash identico para ficheros con distinto contenido en regions pero mismo skeleton
- [ ] `mergePreservationRegions` inyecta regions del fichero existente en el nuevo
- [ ] Regenerar un modulo NO destruye codigo entre marcadores
- [ ] Ficheros sin marcadores funcionan exactamente igual que antes (backward compatible)
- [ ] Tests unitarios para las 3 nuevas funciones

---

## SPEC-02: Component Registry (JSONC)

**Prioridad:** P1
**Dependencias:** ninguna (independiente de SPEC-01)
**Proyecto destino:** aurora-catalyst (NO aurora-catalyst-cli)

### Objetivo

Crear un catalogo estructurado de componentes reutilizables del frontend para que
la IA (Claude Code) consulte ANTES de componer pantallas. Evita que la IA
reinvente componentes que ya existen.

### Contexto

En el prototype se detecto que la IA genera KPI cards, tablas y badges
repetidamente sin extraer composiciones reutilizables. El registry es el
"catalogo" que la IA lee para preferir reuso.

**Ubicacion:** `aurora-catalyst/frontend/.claude/skills/component-registry/`

### Ficheros a crear

#### `SKILL.md`

```markdown
---
name: component-registry
description: >
  Catalogo de componentes reutilizables del proyecto. OBLIGATORIO consultarlo
  antes de componer cualquier pantalla, formulario o vista custom. Preferir
  componentes existentes sobre crear nuevos.
---

## Instrucciones

1. Antes de crear cualquier componente de UI, lee `registry.jsonc`
2. Busca por `category` y `when` para encontrar componentes aplicables
3. Si existe un componente que resuelve tu necesidad, USALO
4. Si no existe, crea el componente y REGISTRALO en el JSONC
5. Nunca dupliques funcionalidad que ya esta en el registry

## Formato del registry

Ver `registry.jsonc` — cada entry tiene: name, selector, path, category,
when (cuando usarlo), inputs, outputs, dependencies, example.
```

#### `registry.jsonc`

Estructura inicial con los componentes que YA existen en `@aurora/`:

```jsonc
{
  "$schema": "./registry.schema.json",
  "version": "1.0.0",
  "components": [
    // --- Data Table Toolkit (ya existen en @aurora/) ---
    {
      "name": "TableSearchComponent",
      "selector": "aurora-table-search",
      "path": "@aurora/components/data-table/table-search",
      "category": "data-table",
      "when": "Busqueda por texto en cualquier listado con DataTable",
      "inputs": [
        { "name": "placeholder", "type": "string", "default": "'Buscar...'" },
      ],
      "outputs": [{ "name": "search", "type": "EventEmitter<string>" }],
      "dependencies": ["@spartan-ng/helm/input"],
      "example": "<aurora-table-search (search)=\"onSearch($event)\" />",
    },
    {
      "name": "TableFiltersComponent",
      "selector": "aurora-table-filters",
      "path": "@aurora/components/data-table/table-filters",
      "category": "data-table",
      "when": "Filtros dropdown multi-select en listados",
      "inputs": [],
      "outputs": [],
      "dependencies": ["@spartan-ng/helm/select"],
      "example": "<aurora-table-filters />",
    },
    {
      "name": "ColumnToggleComponent",
      "selector": "aurora-column-toggle",
      "path": "@aurora/components/data-table/column-toggle",
      "category": "data-table",
      "when": "Toggle de visibilidad de columnas en listados",
      "inputs": [],
      "outputs": [],
      "dependencies": [],
      "example": "<aurora-column-toggle />",
    },
    {
      "name": "TableExportComponent",
      "selector": "aurora-table-export",
      "path": "@aurora/components/data-table/table-export",
      "category": "data-table",
      "when": "Exportar datos de tabla a CSV/Excel",
      "inputs": [],
      "outputs": [],
      "dependencies": [],
      "example": "<aurora-table-export />",
    },
    {
      "name": "TablePaginationComponent",
      "selector": "aurora-table-pagination",
      "path": "@aurora/components/data-table/table-pagination",
      "category": "data-table",
      "when": "Paginacion de listados con DataTable",
      "inputs": [],
      "outputs": [],
      "dependencies": [],
      "example": "<aurora-table-pagination />",
    },

    // --- Relationship Components (POR CREAR — ver SPEC-06) ---
    // aurora-async-search — many-to-one con dataset grande
    // aurora-grid-select-multiple — many-to-many con tabla seleccionable
    // aurora-grid-elements-manager — CRUD anidado para pivots con campos extra
    // aurora-select-element — many-to-one con dropdown

    // --- Display Components (POR CREAR cuando se necesiten) ---
    // aurora-kpi-card — numero destacado con label + trend
    // aurora-badge-status — badge coloreado por estado (enum → color map)
  ],
  "composables": [
    {
      "name": "useGraphqlList",
      "path": "@aurora/modules/graphql/composables/use-graphql-list",
      "category": "data-access",
      "when": "Listados paginados con GraphQL",
      "returns": "{ data, loading, error, refetch, page }",
      "example": "const list = useGraphqlList<IamTag>(TAG_LIST_CONFIG);",
    },
    {
      "name": "useGraphqlDetail",
      "path": "@aurora/modules/graphql/composables/use-graphql-detail",
      "category": "data-access",
      "when": "Detalle de entidad con create/update/delete",
      "returns": "{ entity, loading, create, update, delete }",
      "example": "const detail = useGraphqlDetail<IamTag>(TAG_DETAIL_CONFIG);",
    },
    {
      "name": "useDataTable",
      "path": "@aurora/modules/data-table/use-data-table",
      "category": "data-table",
      "when": "Estado de TanStack Table (sorting, paging, filters)",
      "returns": "{ table, sorting, pagination, columnVisibility }",
      "example": "const dt = useDataTable({ columns, data });",
    },
  ],
}
```

### Criterios de aceptacion

- [ ] `registry.jsonc` parsea sin errores
- [ ] `SKILL.md` referencia al JSONC y explica el flujo
- [ ] Los componentes listados coinciden con los que realmente existen en `@aurora/`
- [ ] Los que estan marcados "POR CREAR" estan comentados, no como entries activas

---

## SPEC-03: Data-Layer Wire-up Skill

**Prioridad:** P1
**Dependencias:** ninguna
**Proyecto destino:** aurora-catalyst (frontend/.claude/skills/)

### Objetivo

Crear una skill que explique a la IA como conectar componentes a la capa de datos
del proyecto. Cubre el gap entre "la IA sabe maquetar" y "la IA sabe consumir
datos reales via GraphQL + composables".

### Fichero a crear

`aurora-catalyst/frontend/.claude/skills/data-layer-wire-up/SKILL.md`

### Contenido de la skill

La skill debe cubrir:

1. **Composables disponibles** — useGraphqlList, useGraphqlDetail, useGraphqlCreate,
   useGraphqlPaginate, useGraphqlDeleteById. Para cada uno: import path, parametros,
   signals que expone, ejemplo.

2. **Config objects** — como crear un `LIST_CONFIG` y `DETAIL_CONFIG`. Estructura:
   query GraphQL, variables, mappers. Referencia a ficheros generados por el CLI
   (`{module}.list-config.ts`, `{module}.detail-config.ts`).

3. **QueryStatement builders** — buildSearchWhere(), buildFilterWhere(),
   buildSortOrder(). Cuando usar cada uno.

4. **Patron de listado** (generated):

   ```
   useGraphqlList(CONFIG) → signals → useDataTable(columns, data) → template
   ```

5. **Patron de detalle** (generated skeleton + custom form body):

   ```
   useGraphqlDetail(CONFIG) → pickModel() → FormBuilder → signalForm → template
   ```

6. **Patron custom** (no-generated, para modulos complejos):

   ```
   inject(Apollo) → watchQuery/mutate → signal/computed → template
   ```

   Explicar cuando usar composables vs Apollo directo.

7. **Anti-patrones**:
   - No usar HttpClient (siempre Apollo/GraphQL)
   - No crear BehaviorSubjects (usar signals)
   - No duplicar queries que el CLI ya genero

### Criterios de aceptacion

- [ ] La skill tiene ejemplos ejecutables basados en modulos reales (iam/tag)
- [ ] Cubre los 3 patrones (list, detail, custom)
- [ ] Referencia ficheros generados por el CLI con paths relativos

---

## SPEC-04: Port skill aurora-development al backend de catalyst

**Prioridad:** P2
**Dependencias:** ninguna
**Proyecto destino:** aurora-catalyst (backend/.claude/skills/)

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

- [ ] Skill funciona en `aurora-catalyst/backend/.claude/skills/aurora-development/`
- [ ] Todos los ejemplos usan el modelo de handler de catalyst (no CQRS)
- [ ] Decision trees actualizados
- [ ] Marcadores `#region AI-generated code` documentados

---

## SPEC-05: Extension del YAML front metadata

**Prioridad:** P2
**Dependencias:** SPEC-01 (preservation regions necesarias para `formMode: composed`)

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

- [ ] `ModuleDefinitionSchema` acepta los nuevos campos sin romper schemas existentes
- [ ] YAMLs existentes (sin los campos nuevos) siguen funcionando identico
- [ ] `formMode: composed` genera marcadores vacios en el detail
- [ ] `formMode: generated` (o ausencia) mantiene comportamiento actual
- [ ] `hideInDetail` filtra campos en form-body.eta
- [ ] `moduleType: custom` es reconocido (aunque la logica que lo usa sea de otra spec)

---

## SPEC-06: Relationship components en @aurora/

**Prioridad:** P2
**Dependencias:** SPEC-02 (registry), SPEC-03 (data-layer wire-up skill)
**Proyecto destino:** aurora-catalyst (frontend/)

### Objetivo

Crear componentes Angular reutilizables para representar relaciones entre
entidades en formularios. Son los equivalentes modernos (Angular 21 + spartan-ng +
signals) de los componentes del aurora viejo (Angular 19 + Angular Material).

### Componentes a crear

| Componente                     | Caso de uso                                    | webComponent.type en YAML       |
| ------------------------------ | ---------------------------------------------- | ------------------------------- |
| `aurora-select-element`        | Many-to-one con dropdown (< 50 opciones)       | `select`                        |
| `aurora-async-search`          | Many-to-one con busqueda async (> 50 opciones) | `async-search-select`           |
| `aurora-grid-select-multiple`  | Many-to-many con tabla seleccionable           | `grid-select-multiple-elements` |
| `aurora-grid-elements-manager` | CRUD anidado para pivots con campos extra      | `grid-elements-manager`         |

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

- [ ] Cada componente es standalone, usa signals (no BehaviorSubjects)
- [ ] Cada componente usa spartan-ng (Helm + Brain) para UI
- [ ] Cada componente esta registrado en el component registry (SPEC-02)
- [ ] Se puede usar dentro del form-body generado por template O dentro de una composicion IA
- [ ] Al menos `aurora-select-element` tiene test unitario

---

## Orden de ejecucion recomendado

```
SPEC-01 (Preservation Regions) ─────┐
                                     ├──→ SPEC-05 (YAML Extension)
SPEC-02 (Component Registry) ───────┤
                                     ├──→ SPEC-06 (Relationship Components)
SPEC-03 (Data-Layer Skill) ─────────┘

SPEC-04 (Port aurora-development) ──── independiente, puede ir en paralelo
```

**Fase 1 (base):** SPEC-01 + SPEC-02 + SPEC-03 en paralelo
**Fase 2 (sobre la base):** SPEC-04 + SPEC-05 + SPEC-06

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
