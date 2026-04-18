// ─── Property Types ─────────────────────────────────────────────────

export type PropertyType =
  | 'array'
  | 'bigint'
  | 'blob'
  | 'blob.long'
  | 'blob.medium'
  | 'blob.tiny'
  | 'boolean'
  | 'char'
  | 'date'
  | 'decimal'
  | 'encrypted'
  | 'enum'
  | 'float'
  | 'id'
  | 'int'
  | 'json'
  | 'jsonb'
  | 'password'
  | 'relationship'
  | 'smallint'
  | 'text'
  | 'timestamp'
  | 'varchar';

export type PropertyIndex = 'index' | 'unique';

export type Gender = 'feminine' | 'masculine';

export type PropertyIndexUsing =
  | 'BRIN'
  | 'Btree'
  | 'GIN'
  | 'GiST'
  | 'HASH'
  | 'spgist';

export type RelationshipType =
  | 'many-to-many'
  | 'many-to-one'
  | 'none'
  | 'one-to-many'
  | 'one-to-one';

export type ResolverType = 'mutation' | 'query';

export type HttpMethod =
  | 'connect'
  | 'delete'
  | 'get'
  | 'head'
  | 'options'
  | 'patch'
  | 'post'
  | 'put'
  | 'trace';

export type WebComponentType =
  | 'async-search-multiple-select'
  | 'async-search-select'
  | 'grid-elements-manager'
  | 'grid-select-element'
  | 'grid-select-multiple-elements'
  | 'multiple-select'
  | 'search-select'
  | 'select';

export type Scope = 'back' | 'front';

export type ScopeElement = 'bounded-context' | 'module';

// ─── Template Elements ──────────────────────────────────────────────

export type TemplateElement =
  | 'backend/@api'
  | 'backend/@app'
  | 'backend/additional-@api'
  | 'backend/application'
  | 'backend/bounded-context'
  | 'backend/env'
  | 'backend/i18n-@app'
  | 'backend/package'
  | 'backend/packages'
  | 'backend/pivot'
  | 'backend/postman'
  | 'backend/test'
  | 'backend/types'
  | 'backend/value-object'
  | 'frontend/application'
  | 'frontend/module'
  | 'frontend/module-translations'
  | 'frontend/packages';

// ─── Property ───────────────────────────────────────────────────────

export interface PropertyArrayOptions {
  enumOptions?: string[];
  length?: number;
  maxLength?: number;
  type: PropertyType;
}

export interface PropertyRelationship {
  aggregateName: string;
  avoidConstraint: boolean;
  field: string;
  isDenormalized?: boolean;
  key?: string;
  modulePath: string;
  packageName?: string;
  pivot?: RelationshipPivot;
  singularName?: string;
  type: RelationshipType;
}

export interface PropertyWebComponent {
  detailSort?: number;
  isDetailHidden?: boolean;
  isListHidden?: boolean;
  listSort?: number;
  property: Property;
  type: WebComponentType;
}

export interface Property {
  aggregateName?: string;
  applyTimezone?: boolean;
  arrayOptions?: PropertyArrayOptions;
  autoIncrement?: boolean;
  decimals?: number[];
  defaultValue?: number | string;
  enumOptions?: string[];
  example?: unknown;
  faker?: string;
  index?: PropertyIndex;
  indexFields?: string[];
  indexName?: string;
  indexUsing?: PropertyIndexUsing;
  isI18n?: boolean;
  length?: number;
  maxLength?: number;
  minLength?: number;
  modulePath?: string;
  name: string;
  nullable?: boolean;
  primaryKey?: boolean;
  readonly?: boolean;
  relationship?: PropertyRelationship;
  type: PropertyType;
  unsigned?: boolean;
  webComponent?: PropertyWebComponent;
}

// ─── Schema ─────────────────────────────────────────────────────────

export interface AdditionalApi {
  httpMethod: HttpMethod;
  path: string;
  resolverType: ResolverType;
}

export interface RelationshipPivot {
  additionalApis?: AdditionalApi[];
  aggregateName: string;
  aggregateProperties: Property[];
  boundedContextName: string;
  excludedFiles?: string[];
  excludedOperations?: string[];
  hasAuditing?: boolean;
  hasOAuth?: boolean;
  hasTenant?: boolean;
  moduleName: string;
  moduleNames: string;
}

export interface ModuleDefinitionSchema {
  additionalApis?: AdditionalApi[];
  aggregateName: string;
  aggregateProperties: Property[];
  boundedContextName: string;
  excludedFiles?: string[];
  excludedOperations?: string[];
  front?: {
    /**
     * Grammatical gender of the module's singular noun. Used by the
     * generator to pick `F`/`M` variants from the global i18n JSON
     * (e.g. `New.F` → "Nueva", `New.M` → "Nuevo"). Ignored by languages
     * without grammatical gender.
     */
    gender?: Gender;
    outlineFontSetIcon?: string;
    outlineIcon?: string;
    solidFontSetIcon?: string;
    solidIcon?: string;
  };
  hasAuditing: boolean;
  hasOAuth: boolean;
  hasTenant: boolean;
  moduleName: string;
  moduleNames: string;
}

/**
 * Build a complete ModuleDefinitionSchema from a RelationshipPivot.
 * Every field is explicit — if ModuleDefinitionSchema gains a new required field,
 * TypeScript will force it to be added here.
 */
export function buildPivotSchema(
  pivot: RelationshipPivot,
): ModuleDefinitionSchema {
  return {
    additionalApis: pivot.additionalApis ?? [],
    aggregateName: pivot.aggregateName,
    aggregateProperties: pivot.aggregateProperties,
    boundedContextName: pivot.boundedContextName,
    excludedFiles: pivot.excludedFiles,
    excludedOperations: pivot.excludedOperations,
    hasAuditing: pivot.hasAuditing ?? false,
    hasOAuth: pivot.hasOAuth ?? false,
    hasTenant: pivot.hasTenant ?? false,
    moduleName: pivot.moduleName,
    moduleNames: pivot.moduleNames,
  };
}

// ─── Lock Files ─────────────────────────────────────────────────────

export interface LockFile {
  integrity: string;
  path: string;
  regions?: Record<string, string>;
}

// ─── Code Generation ────────────────────────────────────────────────

export interface ImportStatement {
  defaultImport?: boolean;
  items: string | string[];
  oneRowByItem?: boolean;
  path: string;
}

export interface ConstructorInjectionStatement {
  className: string;
  readonly?: boolean;
  scope: 'private' | 'protected' | 'public';
  variableName: string;
}

export interface VariableInjectionStatement {
  className: string;
  variableName: string;
}

export interface ReturnTypeStatement {
  className: string;
  variableName: string;
}

// ─── Generation Context ─────────────────────────────────────────────

export interface GenerationContext {
  baseDir: string;
  flags: {
    force?: boolean;
    noGraphQLTypes?: boolean;
    overwriteInterface?: boolean;
    tests?: boolean;
    verbose?: boolean;
  };
  lockFiles: LockFile[];
  overwrittenFiles: string[];
  schema: ModuleDefinitionSchema;
  scope: Scope;
}
