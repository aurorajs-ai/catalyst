/**
 * Frontend twin of `test/helpers/typecheck-rendered.ts` (design.md D5 of the
 * `add-i18n-translations-ui` change).
 *
 * The backend keystone only ships ambients for backend boundaries
 * (`@aurorajs.dev/core-back`, `@nestjs/*`, `@api/graphql`, `@app/<bc>/<mod>`).
 * Increments 2/3 of this change touch FRONTEND `.eta` templates (the
 * translations cell, the resolvers barrel, the form/detail shell, and the
 * `LangService` scaffold) — none of which compile against those backend
 * ambients. This harness stubs the FRONTEND boundaries those templates cross
 * (`@angular/core`, `@angular/router`, `@angular/forms/signals`, `@aurora`,
 * `@jsverse/transloco`, `@tanstack/angular-table`, spartan/ng-icons cosmetic
 * imports, `rxjs`, `environments/environment`) and runs a REAL typecheck
 * (`ts.Program.getPreEmitDiagnostics`, not `transpileModule`) over the
 * rendered `.eta` output, exactly like the backend keystone.
 *
 * Scope: only the symbols the 4 templates under test (translations cell,
 * resolvers, form, detail) actually import. Widget-specific surfaces this
 * change never touches (grid-multi pivot manager, GSME, password/date/color
 * pickers, tabs) are stubbed loosely (`unknown`) rather than precisely —
 * they're cosmetic `@Component.imports` entries for THESE templates, never
 * type-referenced in class bodies, so precision there would buy nothing.
 *
 * FAITHFUL `translatedLocales` (judgment-day Fix 1): the ambient aggregate
 * read type below carries `translatedLocales?: string[] | null` ONLY for i18n
 * fixtures — and that is now a FAITHFUL mirror of what the pipeline actually
 * emits, NOT an invention: the GraphQL SDL read `type` emits
 * `translatedLocales: [GraphQLString!]` and the frontend `.graphql.ts` `fields`
 * selects it (both gated on `hasI18nProperties`, both strategies). graphql-codegen
 * turns `[GraphQLString!]` (nullable list) into `Maybe<Array<string>>`, i.e. an
 * optional `string[] | null` key — exactly the shape declared here. A non-i18n
 * fixture gets no such field, matching the SDL.
 */

import { Project, ts } from 'ts-morph';

import type { Property } from '../../src/generator/domain/model.ts';

import { buildI18nEmbeddedColumns } from '../../src/generator/domain/i18n-embedded.ts';
import {
  getDtoTypeProperty,
  getPropertyName,
  isAllowProperty,
} from '../../src/generator/domain/property-mappers.ts';
import { toCamelCase } from '../../src/generator/utils/string-utils.ts';

export interface FrontendTypecheckFixtureSchema {
  aggregateName: string;
  aggregateProperties: Property[];
  boundedContextName: string;
  /**
   * complete-custom-fields-capability, group 2: when set, the ambient
   * aggregate interface gains a `customFieldValues` relation field — the
   * shape the shared GraphQL fragment selects (task 2.1) and the generated
   * form/form-embed/list templates read (`initial()?.customFieldValues`).
   */
  hasCustomFields?: boolean;
  /**
   * Matches `schema.i18nStrategy ?? 'embedded'` everywhere else in the
   * generator (`handler-utils.ts::buildOptions`, etc.). Drives `fieldDecl`
   * below: EMBEDDED exposes only the per-locale map key on an `isI18n: true`
   * property (e.g. `labelI18n`) — the GraphQL SDL never emits the raw scalar
   * for embedded (see `i18n-embedded.ts` / the `.graphql.eta` template) — while
   * TABLE exposes the scalar (nullable, LEFT JOIN-resolved).
   */
  i18nStrategy?: 'embedded' | 'table';
  moduleName: string;
}

/** camelCase field decl for the frontend (graphql-codegen-shaped) aggregate type. */
function fieldDecl(prop: Property, i18nStrategy: 'embedded' | 'table'): string {
  // Embedded `isI18n: true` fields persist as the derived per-locale jsonb
  // map (design.md D2 of add-i18n-embedded-codegen) — the read type exposes
  // ONLY that map key, never the raw scalar (judgment-day Fix, the bug this
  // ambient used to mask by faithfully mirroring the WRONG contract).
  if (prop.isI18n && i18nStrategy !== 'table') {
    const { i18nName } = buildI18nEmbeddedColumns(prop.name);
    const tsType = getDtoTypeProperty(prop);
    return `${i18nName}?: Record<string, ${tsType}> | null;`;
  }

  const name = toCamelCase(getPropertyName(prop));
  const tsType = getDtoTypeProperty(prop);
  // Table-strategy i18n fields are ALWAYS nullable in the read type (LEFT JOIN —
  // design.md D6b of the sibling i18n-table change); every other field follows its
  // own YAML nullability.
  const nullable = prop.isI18n || prop.nullable !== false;

  return nullable ? `${name}?: ${tsType} | null;` : `${name}: ${tsType};`;
}

/**
 * Ambient `@src/src/app/aurora.types` module for one fixture — the
 * graphql-codegen-shaped read type the frontend imports. See the KNOWN GAP
 * doc-comment above re: `translatedLocales`.
 */
export function buildAuroraTypesAmbient(
  schema: FrontendTypecheckFixtureSchema,
): string {
  const i18nStrategy = schema.i18nStrategy ?? 'embedded';
  const props = schema.aggregateProperties
    .filter((p) =>
      isAllowProperty(schema.moduleName, p, { allowOneToManyRelationShip: true }),
    )
    // `type: relationship` properties (many-to-many, HasOne/BelongsTo nav) have
    // no direct scalar DTO type -- `DTO_TYPES` has no 'relationship' entry, so
    // `getDtoTypeProperty` throws for them. The real graphql-codegen read type
    // exposes these as a nav-alias field typed after the RELATED aggregate,
    // which this per-fixture builder cannot derive on its own anyway — callers
    // whose rendered output references a relation nav field (e.g. `row.section`)
    // must augment the interface themselves via `extraAmbient` (see
    // `i18n-relational-coverage.test.ts` / `i18n-relation-columns.test.ts` for
    // the pattern).
    .filter((p) => p.type !== 'relationship');
  const hasI18n = schema.aggregateProperties.some((p) => p.isI18n);
  const fields = props.map((p) => fieldDecl(p, i18nStrategy)).join('\n  ');

  return `
declare module '@src/src/app/aurora.types' {
  export interface CoreLang {
    id: string;
    iso6392: string;
    iso6393: string;
    ietf: string;
    name: string;
    image?: string | null;
    isActive: boolean;
    sort?: number | null;
  }

  export interface ${schema.aggregateName} {
  ${fields}
  ${hasI18n ? 'translatedLocales?: string[] | null;' : ''}
  ${schema.hasCustomFields ? 'customFieldValues?: Array<{ id: string; definitionId: string; valueText?: string | null; valueNumber?: number | null; valueDate?: string | null; valueBoolean?: boolean | null; valueOptionId?: string | null; valueOptionIds?: string[] | null } | null> | null;' : ''}
  }
}
`;
}

/** Static ambient for `@angular/core` — only the reactive-primitives surface these templates use. */
const ANGULAR_CORE_AMBIENT = `
declare module '@angular/core' {
  export declare function Component(config?: Record<string, unknown>): ClassDecorator;
  export declare function inject<T>(token: abstract new (...args: any[]) => T): T;

  export interface Signal<T> {
    (): T;
  }
  export interface WritableSignal<T> extends Signal<T> {
    set(value: T): void;
    update(fn: (value: T) => T): void;
    asReadonly(): Signal<T>;
  }
  export declare function signal<T>(initialValue: T): WritableSignal<T>;
  export declare function computed<T>(fn: () => T): Signal<T>;
  export declare function linkedSignal<T>(fn: () => T): WritableSignal<T>;
  export interface EffectRef {
    destroy(): void;
  }
  export declare function effect(fn: () => void): EffectRef;
  // migrate-custom-field-capture-to-signal-forms (design D4): the
  // {source, computation} overload — real signature, real @angular/core
  // 22.1.5 (core.d.ts) — used by a hasCustomFields host so the catalog
  // arriving late merges instead of wiping static fields.
  export declare function linkedSignal<S, D>(options: {
    source: () => S;
    computation: (source: S, previous?: { source: S; value: D }) => D;
  }): WritableSignal<D>;

  export interface InputSignal<T> {
    (): T;
  }
  // Real Angular's \`input()\` has a zero-arg overload for a genuinely optional
  // input (returns \`InputSignal<T | undefined>\`) alongside the with-default
  // overload below — needed since \`transportMode\` (add-create-only-property-
  // semantics) is declared unconditionally as \`input<'new' |
  // 'edit'>()\`, with no default, on every generated form.
  export declare function input<T>(): InputSignal<T | undefined>;
  export declare function input<T>(initialValue: T): InputSignal<T>;
  export declare namespace input {
    function required<T>(): InputSignal<T>;
  }
  export interface OutputEmitterRef<T> {
    emit(value: T): void;
  }
  export declare function output<T = void>(): OutputEmitterRef<T>;
  export declare function viewChild<T>(locator: abstract new (...args: any[]) => T): Signal<T | undefined>;
  export declare class Injector {}
  export declare function runInInjectionContext<T>(injector: Injector, fn: () => T): T;
  export interface OnInit {
    ngOnInit(): void;
  }
}
`;

/**
 * Static ambient for `@angular/core/rxjs-interop` — the `toSignal` surface
 * the generated form/form-embed templates use to bridge the catalog port's
 * Observable into a signal (complete-custom-fields-capability, group 2).
 */
const RXJS_INTEROP_AMBIENT = `
declare module '@angular/core/rxjs-interop' {
  import type { Observable } from 'rxjs';
  import type { Signal } from '@angular/core';

  export declare function toSignal<T>(source: Observable<T>, options: { initialValue: T }): Signal<T>;
}
`;

/** Static ambient for `@angular/router` — ActivatedRouteSnapshot/ResolveFn surface. */
const ANGULAR_ROUTER_AMBIENT = `
declare module '@angular/router' {
  import type { Observable } from 'rxjs';

  export interface ParamMap {
    get(name: string): string | null;
  }
  export interface ActivatedRouteSnapshot {
    paramMap: ParamMap;
    // Real Angular types this \`any\` (\`Data = { [key: string]: any }\`) — every generated
    // detail/resolver template reads \`route.snapshot.data['x']\` and assigns the result
    // straight into a precisely-typed signal/const without a cast, exactly like real
    // Angular call sites do. Typing this \`unknown\` would force a cast the real templates
    // never emit and would flag every existing (non-i18n) call site as a false positive.
    data: Record<string, any>;
  }
  export declare class ActivatedRoute {
    snapshot: ActivatedRouteSnapshot;
  }
  export declare class Router {
    navigate(commands: unknown[]): Promise<boolean>;
  }
  export type ResolveFn<T> = (
    route: ActivatedRouteSnapshot,
    state?: unknown,
  ) => T | Promise<T> | Observable<T>;
}
`;

/** Static ambient for `rxjs` — hand-stubbed (no real rxjs types available in this CLI's deps). */
const RXJS_AMBIENT = `
declare module 'rxjs' {
  export interface Observable<T> {
    readonly __witness?: T;
    pipe<R>(op1: (source: Observable<T>) => Observable<R>): Observable<R>;
    pipe<R1, R2>(
      op1: (source: Observable<T>) => Observable<R1>,
      op2: (source: Observable<R1>) => Observable<R2>,
    ): Observable<R2>;
    subscribe(next?: (value: T) => void): { unsubscribe(): void };
  }
  export declare function of<T>(value: T): Observable<T>;
  export declare function forkJoin<T extends Record<string, Observable<any>>>(
    sources: T,
  ): Observable<{ [K in keyof T]: T[K] extends Observable<infer U> ? U : never }>;
  export declare function map<T, R>(fn: (value: T, index: number) => R): (source: Observable<T>) => Observable<R>;
  export declare function switchMap<T, R>(fn: (value: T, index: number) => Observable<R>): (source: Observable<T>) => Observable<R>;
  export declare function firstValueFrom<T>(source: Observable<T>): Promise<T>;
  export declare function lastValueFrom<T>(source: Observable<T>): Promise<T>;
}
`;

/** Static ambient for `@angular/forms/signals` — Signal Forms surface used by generated forms. */
const SIGNAL_FORMS_AMBIENT = `
declare module '@angular/forms/signals' {
  export interface SchemaPath<T> {
    readonly __phantom?: T;
  }
  export type PathTree<T> = { [K in keyof T]-?: SchemaPath<T[K]> };

  export interface FieldState {
    invalid(): boolean;
    touched(): boolean;
    dirty(): boolean;
  }
  /*
   * migrate-custom-field-capture-to-signal-forms: every root/child field
   * (including a Record-typed field like \`customFieldValues\`) resolves to
   * a FieldTree, so class-body code that reads \`signalForm.
   * customFieldValues\` typechecks as FieldTree<Record<string,
   * CustomFieldCaptureValue>>. The \`[fields]\`/\`[groups]\` bindings live in
   * the template string, which this harness does not AOT-typecheck: a
   * swapped binding is caught by the real Angular build of a generated
   * module, not here. The phantom property only carries the generic for
   * nominal distinction; it is never read.
   */
  export interface FieldTree<T> {
    (): FieldState;
    readonly __fieldTreeOf?: T;
  }
  export type SignalFormRoot<T> = { [K in keyof T]: FieldTree<T[K]> } & (() => { invalid(): boolean; dirty(): boolean });

  export declare class FormField {}

  export declare function form<T extends Record<string, unknown>>(
    model: () => T,
    schemaFn?: (path: PathTree<T>) => void,
  ): SignalFormRoot<T>;
  export declare function submit<T>(form: SignalFormRoot<T>, action: () => Promise<void> | void): Promise<void>;
  export declare function required<T>(path: SchemaPath<T>): void;
  export declare function maxLength<T>(path: SchemaPath<T>, n: number): void;
  export declare function minLength<T>(path: SchemaPath<T>, n: number): void;
  export declare function disabled<T>(path: SchemaPath<T>, config?: { when?: () => boolean | string }): void;
  // migrate-custom-field-capture-to-signal-forms: applyEach applies one
  // schema to every entry of a Record-typed path (design D1); validate is
  // the primitive customFieldCaptureEntrySchema builds its rules from
  // (@aurora ambient below). Both are loose here on purpose — the templates
  // under test never construct a schema inline, they pass the pre-built
  // \`customFieldCaptureEntrySchema(...)\` result straight through.
  export declare function applyEach<T>(path: SchemaPath<T>, schema: unknown): void;
  export declare function validate<T>(path: SchemaPath<T>, logic: unknown): void;
}
`;

/** Static ambient for `@jsverse/transloco` — cosmetic directive/scope helpers. */
const TRANSLOCO_AMBIENT = `
declare module '@jsverse/transloco' {
  export declare function provideTranslocoScope(...scopes: string[]): unknown;
  export declare class TranslocoDirective {}
  export declare class TranslocoService {
    translate(key: string, params?: Record<string, unknown>): string;
    getActiveLang(): string;
  }
}
`;

/**
 * Static ambient for `@apollo/client/core` — the `TypedDocumentNode<TResult,
 * TVariables>` surface `static-graphql-documents` uses to annotate every
 * emitted GraphQL document (fragment + operations) and to type the query
 * fetchers. Structurally a `DocumentNode` with optional phantom fields, so a
 * plain `gql\`...\`` value is assignable with no cast — mirrored here as a
 * loose shape (no real `DocumentNode` fields needed by these compile-checks).
 */
const APOLLO_CLIENT_CORE_AMBIENT = `
declare module '@apollo/client/core' {
  export interface TypedDocumentNode<TResult = unknown, TVariables = unknown> {
    readonly __apiType?: (variables: TVariables) => TResult;
  }
  export interface DefaultContext {
    [key: string]: unknown;
  }
}
`;

/**
 * Static ambient for `graphql-tag` — the `gql` template-tag every emitted
 * `<module>.graphql.ts` document uses. Returns `{}` (structurally assignable
 * to ANY `TypedDocumentNode<TResult, TVariables>`, since every one of its
 * properties is optional) — good enough to typecheck the annotation without
 * modeling a real `DocumentNode`.
 */
const GRAPHQL_TAG_AMBIENT = `
declare module 'graphql-tag' {
  export default function gql(strings: TemplateStringsArray, ...values: unknown[]): {};
}
`;

/** Static ambient for `@tanstack/angular-table` — cell context surface. */
const TANSTACK_ANGULAR_TABLE_AMBIENT = `
declare module '@tanstack/angular-table' {
  export interface CellContext<TData, TValue> {
    row: { original: TData };
  }
  export declare function injectFlexRenderContext<T>(): T;
  export declare function flexRenderComponent(component: unknown, options?: unknown): unknown;
}
`;

/**
 * Static ambient for `@angular/common` — the `NgTemplateOutlet` directive a
 * `hasCustomFieldGroupTabs` view-mode form imports (design D3,
 * add-custom-field-layout) to render the static field `<ng-template>` once,
 * in both the flat and tabbed runtime branches. Cosmetic — never
 * type-referenced in the class body, only a `@Component.imports` entry.
 */
const ANGULAR_COMMON_AMBIENT = `
declare module '@angular/common' {
  export declare class NgTemplateOutlet {}
}
`;

/** Static ambient for `environments/environment` — the D3/D4 `lang.base`/`lang.langs` surface. */
const ENVIRONMENT_AMBIENT = `
declare module 'environments/environment' {
  export interface Environment {
    lang: {
      base: string;
      fallback: string;
      langs: string[];
    };
  }
  export declare const environment: Environment;
}
`;

/** Cosmetic ambients: imported only as `@Component.imports` array entries, never type-referenced. */
const COSMETIC_AMBIENT = `
declare module '@ng-icons/core' {
  export declare function provideIcons(icons: Record<string, unknown>): unknown;
  export declare class NgIcon {}
}
declare module '@ng-icons/lucide' {
  export declare const lucideLanguages: unknown;
  export declare const lucideCircleHelp: unknown;
  export declare const lucidePlus: unknown;
}
declare module '@spartan-ng/helm/dialog' {
  export declare const HlmDialogImports: unknown[];
}
declare module '@spartan-ng/helm/tooltip' {
  export declare const HlmTooltipImports: unknown[];
}
declare module '@spartan-ng/helm/button' {
  export declare const HlmButtonImports: unknown[];
}
declare module '@spartan-ng/helm/dropdown-menu' {
  export declare const HlmDropdownMenuImports: unknown[];
}
declare module '@spartan-ng/helm/card' {
  export declare const HlmCardImports: unknown[];
}
declare module '@spartan-ng/helm/spinner' {
  export declare const HlmSpinnerImports: unknown[];
}
declare module '@spartan-ng/helm/field' {
  export declare const HlmFieldImports: unknown[];
}
declare module '@spartan-ng/helm/input' {
  export declare const HlmInputImports: unknown[];
}
declare module '@spartan-ng/helm/label' {
  export declare const HlmLabelImports: unknown[];
}
declare module '@spartan-ng/helm/textarea' {
  export declare const HlmTextareaImports: unknown[];
}
declare module '@spartan-ng/helm/switch' {
  export declare const HlmSwitchImports: unknown[];
}
declare module '@spartan-ng/helm/select' {
  export declare const HlmSelectImports: unknown[];
}
declare module '@spartan-ng/helm/tabs' {
  export declare const HlmTabsImports: unknown[];
}
declare module '@spartan-ng/helm/alert-dialog' {
  export declare class HlmAlertDialog {
    open(): void;
  }
  export declare const HlmAlertDialogImports: unknown[];
}
declare module '@spartan-ng/brain/sonner' {
  export declare function toast(message: string): void;
  export declare namespace toast {
    function success(message: string): void;
  }
}
`;

/**
 * Static ambient for `@aurora` — the composables/pipes/components surface these
 * 4 templates import. Scoped to what a NON-relational, NON-tabbed, NON-widget
 * i18n fixture needs (the fixtures this change's tests exercise); other
 * `@aurora` symbols the wider frontend generator emits for relational/widget
 * fixtures are out of scope for these specific compile-checks.
 */
const AURORA_AMBIENT = `
declare module '@aurora' {
  import type { Signal } from '@angular/core';
  import type { FieldTree } from '@angular/forms/signals';
  import type { TypedDocumentNode } from '@apollo/client/core';
  import type { CoreLang } from '@src/src/app/aurora.types';
  import type { Observable } from 'rxjs';

  // add-guided-action-prefill (design D2/D6): the registry the generated form registers with
  // when its module declares \`hasAssistant: true\`.
  export interface AssistedFieldDescriptor {
    name: string;
    kind: 'boolean' | 'enum' | 'other' | 'relation' | 'text';
    labelKey: string;
    options?: { value: string; labelKey?: string }[];
    isMasked: boolean;
  }
  export declare class AssistedFormService {
    register(registration: {
      formId: string;
      mode: Signal<'new' | 'edit'>;
      form: unknown;
      fields: AssistedFieldDescriptor[];
    }): void;
  }

  export declare class LangService {
    panel(): CoreLang[];
    active(): CoreLang[];
  }

  export declare const langFlagIcons: Record<string, string>;
  export declare function langFlagIconName(image: string | null | undefined): string | undefined;

  export declare function useAggregateShell<T>(config: { listConfig: unknown; detailConfig: unknown }): {
    // 'list' re-exposes the underlying 'useGraphqlList' composable — only
    // 'deleteById' is precisely typed here (the delete-translation button in
    // the i18n detail shell is the only consumer of shell.list today).
    list: {
      deleteById(id: string, headers?: Record<string, string>): Observable<unknown>;
      paginate(input: unknown): Observable<DataTableData<T>>;
    };
    fetchForEdit: (id: string, variables?: unknown) => Promise<T | null>;
    initial: () => T | null;
    setInitial: (value: T | null) => void;
    /* headers? mirrors the real consumer signature (point 3a of the i18n
       program): useAggregateShell.save forwards them to detail.create/update
       so i18n writes can pin Content-Language. */
    save: (value: T, mode: 'new' | 'edit', headers?: Record<string, string>) => Promise<void>;
    loading: () => boolean;
    error: () => Error | null;
  };
  export declare function useBreadcrumbs(items: unknown[]): unknown;

  export declare class ManualService {
    chapterForRoute(route: string): string | null;
  }
  export declare class ManualHelpService {
    openHelp(chapterId: string): void;
  }

  export declare function buildSortOrder(order: unknown[]): unknown;
  export declare const DEFAULT_PAGE_SIZE: number;

  // add-table-identity-and-url-working-state: what the generated list resolver and list
  // component import to read and bind the URL working state.
  export interface TableWorkingState {
    search: string;
    sort: { id: string; desc: boolean } | null;
    page: number;
    size: number;
    filter: unknown;
  }
  export interface ResolvedWorkingState {
    state: TableWorkingState;
    issues: Array<'filter' | 'sort' | 'page' | 'size'>;
    filter: 'none' | 'valid' | 'invalid' | 'deferred';
    deferredFilterRaw?: string;
    skipFetch: boolean;
  }
  export declare const CUSTOM_FIELD_COLUMN_PREFIX: string;
  export declare function buildFilterWhere(tree: unknown, columns: unknown, resolveFilter?: unknown): unknown;
  export declare function buildSearchWhere(value: string, columns: unknown): unknown;
  export declare function buildWorkingStateMetadata(
    columns: unknown,
    options: { defaultPageSize?: number; deferredColumnPrefixes?: string[] },
  ): unknown;
  export declare function resolveListWorkingState(
    route: unknown,
    options: { tableId: string; metadata: unknown },
  ): ResolvedWorkingState;
  export declare function toColumnFilters(tree: unknown, columns: unknown[]): unknown[];

  export interface FindByIdVariables {
    readonly constraint?: unknown;
    readonly headers?: Record<string, string>;
  }
  export interface FetchVariables {
    readonly query?: unknown;
    readonly constraint?: unknown;
    readonly headers?: Record<string, string>;
  }
  /*
   * static-graphql-documents (D3 clean break): the runtime fields
   * composition is gone -- the fetchers take the passed document as-is.
   * queryFindById/queryGet now INFER their result shape from the
   * TypedDocumentNode's own TData (the fragment-typed selection), keyed by
   * the literal key argument -- no caller-supplied generic. queryPaginate
   * keeps an explicit caller-supplied generic for the ROW item type: its
   * rows field is an untyped JSON scalar (paginationQuery carries no
   * fragment), so there is nothing to infer the item type FROM.
   */
  export declare function queryFindById<TData extends object, TKey extends keyof TData & string = keyof TData & string>(
    statement: TypedDocumentNode<TData, unknown>,
    key: TKey,
    id: string,
    variables?: FindByIdVariables,
  ): Observable<TData[TKey] | null>;
  export declare function queryPaginate<T>(
    statement: unknown,
    key: string,
    variables?: FetchVariables,
  ): Observable<{ count: number; total: number; rows: T[] }>;
  export declare function queryGet<TData extends object, TKey extends keyof TData & string = keyof TData & string>(
    statement: TypedDocumentNode<TData, unknown>,
    key: TKey,
    variables?: FetchVariables,
  ): Observable<TData[TKey]>;
  export declare function getRelationsNode(columns: unknown): Record<string, unknown> | undefined;

  export interface DataTableData<T> {
    count: number;
    rows: T[];
    total: number;
  }
  export interface ServerTableState {
    readonly sorting: unknown[];
    readonly pagination: { pageIndex: number; pageSize: number };
    readonly filter: unknown;
    readonly search: string;
  }
  export declare function expandDisplayFieldTemplate(template: string, item: Record<string, unknown>): string;
  export interface PaginatedDataTable<T> {
    data: Signal<DataTableData<T>>;
    loading: Signal<boolean>;
    sort: { set(value: unknown[]): void };
    pagination: { set(value: { pageIndex: number; pageSize: number }): void };
    search: { set(value: string): void };
    refetch(): Promise<void>;
    seed(data: DataTableData<T>): void;
  }
  export declare function usePaginatedDataTable<T>(config: {
    defaultPageSize?: number;
    [key: string]: unknown;
    paginate: (input: unknown) => Observable<DataTableData<T>>;
    columns: DataTableColumnDef<T>[];
    searchableColumnIds: string[];
    relations?: () => unknown;
  }): PaginatedDataTable<T>;
  export declare function useGraphqlList<T>(config: unknown): {
    paginate(input: unknown): Observable<DataTableData<T>>;
  };
  export interface CellContext<T> {
    getValue<V = unknown>(): V;
  }
  export interface DataTableColumnDef<T> {
    accessorKey?: string;
    accessorFn?: (row: T) => unknown;
    id?: string;
    size?: number;
    minSize?: number;
    relation?: { association: string };
    label?: () => string;
    header?: string | (() => unknown);
    sortable?: boolean;
    searchable?: boolean;
    filterable?: boolean;
    exportable?: boolean;
    sticky?: 'left' | 'right';
    cell?: (info: CellContext<T>) => unknown;
    [key: string]: unknown;
  }

  export declare class ValidationMessagePipe {
    transform(...args: unknown[]): string;
  }

  // Relational widget directives + the Option adapter pipe — imported by forms
  // that render a search-select family widget (cosmetic @Component.imports
  // entries; never type-referenced in the class body).
  export declare class SearchSelect {}
  export declare class Select {}
  export declare class MultipleSearchSelect {}
  export declare class AsyncSearchSelect {}
  export declare class AsyncMultipleSearchSelect {}
  export declare class GridSelectElement {}
  // List component chrome: cosmetic \`@Component.imports\` entries and the working-state helpers.
  export declare class ColumnToggle {}
  export declare class DataTable {}
  export declare class DataTableViews {}
  export declare class HeadSelection {}
  export declare class RowSelection {}
  export declare class TableExport {}
  export declare class TableFilters {}
  export declare class TablePagination {}
  export declare class TableSearch {}
  export declare function getExportableColumns(columns: unknown): unknown[];
  export declare function getFilterableColumns(columns: unknown): unknown[];
  export declare function getToggleableColumns(columns: unknown): unknown[];
  export declare function listContainerClass(mode: string): string;
  export declare function useRelationFilterSource<T>(config: unknown): unknown;
  export declare function useUrlWorkingState(config: unknown): unknown;
  export declare class ToOptionsPipe {
    transform(...args: unknown[]): unknown;
  }
  export interface Option {
    value: string;
    label: string;
  }

  export declare function getSearchableColumnIds(columns: unknown): string[];
  export declare function useAsyncSearchList<T>(config: unknown): unknown;

  export declare function resolveI18nValue(
    map: Record<string, string> | null | undefined,
    activeLang: string | undefined,
    translatedLocales?: string[] | null,
  ): string;

  // complete-custom-fields-capability, group 2 (design.md D7) — the
  // framework catalog port + its local structural types, and the
  // presentational capture-form component. Shaped so the generated
  // form/form-embed/list templates need no explicit mapping: a
  // CustomFieldCatalogGroup[] is already structurally assignable where
  // CustomFieldCaptureGroup[] is expected (extra key/searchable/filterable
  // fields on the definition are fine for a variable, not a literal).
  export interface CustomFieldCatalogOption {
    readonly id: string;
    readonly label: string;
  }
  export interface CustomFieldCatalogDefinition {
    readonly definitionId: string;
    /** add-custom-field-layout, design D8/D6: ordering tiebreaker + admin layout classes. */
    readonly rowId: number;
    readonly key: string;
    readonly type: 'text' | 'number' | 'date' | 'boolean' | 'select' | 'multiselect';
    readonly label: string;
    readonly required: boolean;
    readonly searchable: boolean;
    readonly filterable: boolean;
    readonly scale?: number | null;
    readonly sort?: number | null;
    readonly classes?: string | null;
    readonly options?: ReadonlyArray<CustomFieldCatalogOption>;
  }
  export interface CustomFieldCatalogGroup {
    readonly groupId: string;
    /** add-custom-field-layout, design D8/D6: ordering tiebreaker. */
    readonly rowId: number;
    readonly label: string;
    /** Image URL rendered as an \`<img>\` next to the label (design D7). */
    readonly icon?: string | null;
    readonly sort?: number | null;
    /** Whether this group renders as its own runtime tab (design D2/D3/D4). */
    readonly isTab?: boolean;
    /** CSS utility classes merged over the default section-header classes (design D6/D7). */
    readonly headerClasses?: string | null;
    readonly definitions: ReadonlyArray<CustomFieldCatalogDefinition>;
  }
  export interface CustomFieldCatalog {
    readonly groups: ReadonlyArray<CustomFieldCatalogGroup>;
  }
  export declare abstract class CustomFieldCatalogService {
    abstract fetch(entityType: string): Observable<CustomFieldCatalog>;
  }
  export interface CustomFieldValueSubmission {
    readonly definitionId: string;
    readonly value: unknown;
  }
  // migrate-custom-field-capture-to-signal-forms (design D1): the raw
  // captured value shape a customFieldValues record entry holds.
  export type CustomFieldCaptureValue = string | number | boolean | ReadonlyArray<string> | null;
  // D1/D6: the applyEach entry schema — loose on both params since the
  // templates under test only ever forward them opaquely to applyEach.
  // add-encrypted-custom-field-type, design.md D6: second, required
  // persistedDefinitionIds param.
  export declare function customFieldCaptureEntrySchema(
    definitionsById: unknown,
    persistedDefinitionIds: unknown,
  ): unknown;
  // D4: seeds the customFieldValues record from a definitions list and the
  // entity's persisted values.
  export declare function buildCustomFieldCaptureModel(
    definitions: unknown,
    values: unknown,
  ): Record<string, CustomFieldCaptureValue>;
  // D3: reduces the edited record to the submission set (a seed diff).
  export declare function buildCustomFieldSubmission(
    definitions: unknown,
    value: Record<string, CustomFieldCaptureValue>,
    seed: Record<string, CustomFieldCaptureValue>,
  ): ReadonlyArray<CustomFieldValueSubmission>;
  // D4: merges the model when only the catalog/definitions changed, keeping
  // values the user already typed for surviving keys.
  export declare function mergeCustomFieldCaptureModel(
    previous: Record<string, CustomFieldCaptureValue>,
    seed: Record<string, CustomFieldCaptureValue>,
  ): Record<string, CustomFieldCaptureValue>;
  // D1: presentational — the component exposes no instance API. Nothing
  // in a generated host's CLASS body reads CustomFieldCaptureForm's instance
  // members any more (only its selector/inputs appear inside the template
  // string, which this harness does not AOT-typecheck — see the file doc
  // comment). add-custom-field-layout adds a \`showGroupHeader\` input to the
  // real component, but it is bound only from the template string (never
  // read from the class body), so it needs no stub here either.
  export declare class CustomFieldCaptureForm {}

  // add-custom-field-layout (design D6): the ordering rule and the group-tab
  // error predicate, now consumed directly by a hasCustomFields host's class
  // body (customFieldGroups/customFieldTabGroups/customFieldGroupTabIdsWithErrors
  // computeds). Generic over the group shape so the host's own
  // CustomFieldCatalogGroup (rowId/isTab/headerClasses/icon intact) round-trips
  // through orderCustomFieldGroups unchanged — the real signature is concrete
  // (CustomFieldCaptureGroup[] -> CustomFieldCaptureGroup[]), but a
  // CustomFieldCatalogGroup[] is structurally assignable there (see the file
  // doc comment on CustomFieldCatalogGroup above), so the generic stub
  // preserves that same assignability without a second parallel interface.
  export declare function orderCustomFieldGroups<
    G extends { readonly definitions: ReadonlyArray<unknown> },
  >(groups: ReadonlyArray<G>): G[];
  export declare function customFieldGroupHasErrors(
    group: { readonly definitions: ReadonlyArray<{ readonly definitionId: string }> },
    fields: FieldTree<Record<string, CustomFieldCaptureValue>>,
  ): boolean;
}
`;

export interface FrontendTypecheckOptions {
  /**
   * Extra ambient declarations to concat with the built-in ones — e.g.
   * relation-target aggregate interfaces (module augmentation of
   * `@src/src/app/aurora.types` merges across files). Use for fixtures whose
   * emitted code references a type/symbol beyond the aggregate under test.
   */
  extraAmbient?: string;
  /** Virtual path of the file under test, e.g. `/features/label-detail.component.ts`. */
  fileName: string;
  /** Fixture schema the source was rendered against — drives the `@src/src/app/aurora.types` ambient. */
  schema: FrontendTypecheckFixtureSchema;
  /** Extra sibling files the source's relative imports resolve against (virtual path -> source). */
  siblingFiles?: Record<string, string>;
  /** Rendered TypeScript source under test. */
  source: string;
}

/**
 * Typechecks a rendered frontend `.eta` output file in isolation, using a REAL
 * typechecking program (`ts.Program` via ts-morph), against the ambients
 * above plus any fixture-specific sibling files (local relative imports like
 * `./<mod>.detail-config`, which are NOT external boundaries — TypeScript
 * only resolves relative `declare module` specifiers against the declaring
 * file's own directory, so those must be real sibling source files in the
 * in-memory project, not `declare module` ambients).
 */
export function typecheckRenderedFrontend(
  options: FrontendTypecheckOptions,
): ts.Diagnostic[] {
  const project = new Project({
    compilerOptions: {
      esModuleInterop: true,
      experimentalDecorators: true,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      skipLibCheck: true,
      strict: true,
      target: ts.ScriptTarget.ES2022,
      useUnknownInCatchVariables: false,
    },
    useInMemoryFileSystem: true,
  });

  const ambient = [
    ANGULAR_CORE_AMBIENT,
    RXJS_INTEROP_AMBIENT,
    ANGULAR_ROUTER_AMBIENT,
    ANGULAR_COMMON_AMBIENT,
    APOLLO_CLIENT_CORE_AMBIENT,
    GRAPHQL_TAG_AMBIENT,
    RXJS_AMBIENT,
    SIGNAL_FORMS_AMBIENT,
    TRANSLOCO_AMBIENT,
    TANSTACK_ANGULAR_TABLE_AMBIENT,
    ENVIRONMENT_AMBIENT,
    COSMETIC_AMBIENT,
    AURORA_AMBIENT,
    buildAuroraTypesAmbient(options.schema),
    options.extraAmbient ?? '',
  ].join('\n');

  project.createSourceFile('/ambient.d.ts', ambient);

  for (const [path, content] of Object.entries(options.siblingFiles ?? {})) {
    project.createSourceFile(path, content);
  }

  const targetFile = project.createSourceFile(options.fileName, options.source);

  const diagnostics = project.getPreEmitDiagnostics();

  return diagnostics
    .map((d) => d.compilerObject)
    .filter((d) => d.file?.fileName === targetFile.getFilePath());
}

export { formatDiagnostics } from './typecheck-rendered.ts';
