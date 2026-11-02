import type { Property, PropertyType } from './model.js';

import { toSnakeCase } from '../utils/string-utils.js';

export const FRONT_APPS_CONTAINER = '@apps';
export const FRONT_TYPES_PATH = '@src/app/aurora.types';

/** Branch of an installed project that holds the pristine scaffold: the merge base of `catalyst upgrade`. */
export const SCAFFOLD_BRANCH = 'aurora/scaffold';
export const APP_CONTAINER = '@app';
export const API_CONTAINER = '@api';
export const DASHBOARD_CONTAINER = 'app/domains/admin/apps';
export const ADMIN_CONTAINER = 'app/domains/admin';
export const DASHBOARD_TRANSLATIONS = 'public/i18n';
export const AURORA_CORE_BACK = '@aurorajs.dev/core-back';
export const AURORA_CORE_FRONT = '@aurorajs.dev/core-front';
export const AURORA_LOCAL_PACKAGE = '@aurora';
export const SCHEMA_DEFINITION_EXTENSION = '.aurora.yaml';
export const CONFIG_YAML_VERSION = '0.0.1';
export const LOCK_JSON_VERSION = '0.2.0';

export const TIMESTAMP_FIELDS = ['createdAt', 'updatedAt', 'deletedAt'];
export const DELETED_AT_FIELD = ['deletedAt'];

/** SHA1 hashes of sentinel lines used to mark generator-ignored files. */
export const FILE_TAGS = {
  ignoredFile: '8ca93fe73cc6e48cde17e74342122d3b86210ff5',
  ignoredGraphQLFile: '03b1aa4e5de61b13327591869a4c96d5f82de70c',
  ignoredHtmlFile: '4e6c548816bc0b2087633182f1e7e0f75ecba428',
} as const;

export const SKIP_DIRECTORIES = ['node_modules', 'dist', 'coverage', 'cliter'];

export const ALLOWED_RENDER_EXTENSIONS = [
  '.ts',
  '.js',
  '.json',
  '.graphql',
  '.env',
  '.md',
  '.txt',
  '.htm',
  '.html',
  '.yaml',
];

export const AVOID_OVERWRITING_FILES = [
  'backend/@app/index.ts',
  'backend/@app/__bounded_context_name__.seed.ts',
  'backend/@api/__bounded_context_name__.module.ts',
  'frontend/module/__bounded_context_name__.navigation.ts',
  'frontend/module/__bounded_context_name__.module.ts',
  'frontend/module/__bounded_context_name__.routes.ts',
  'frontend/module/index.ts',
  'frontend/module-translations/en.json',
  'frontend/module-translations/es.json',
];

/** Maps PropertyType → JavaScript/TypeScript type string */
export const JAVASCRIPT_TYPES: Record<string, string> = {
  array: 'string[]',
  bigint: 'number',
  blob: 'string',
  'blob.long': 'string',
  'blob.medium': 'string',
  'blob.tiny': 'string',
  boolean: 'boolean',
  char: 'string',
  date: 'string',
  dateTime: 'string',
  decimal: 'number',
  encrypted: 'string',
  enum: 'string',
  float: 'number',
  id: 'string',
  int: 'number',
  json: 'any',
  jsonb: 'any',
  manyToMany: 'string[]',
  password: 'string',
  secret: 'string',
  smallint: 'number',
  text: 'string',
  timestamp: 'number',
  varchar: 'string',
};

/** Maps PropertyType → JavaScript model type (Buffer for blobs) */
export const JAVASCRIPT_MODEL_TYPES: Record<string, string> = {
  array: 'string[]',
  bigint: 'number',
  blob: 'Buffer',
  'blob.long': 'Buffer',
  'blob.medium': 'Buffer',
  'blob.tiny': 'Buffer',
  boolean: 'boolean',
  char: 'string',
  date: 'string',
  dateTime: 'string',
  decimal: 'number',
  encrypted: 'string',
  enum: 'string',
  float: 'number',
  id: 'string',
  int: 'number',
  json: 'any',
  jsonb: 'any',
  manyToMany: 'string[]',
  password: 'string',
  secret: 'string',
  smallint: 'number',
  text: 'string',
  timestamp: 'number',
  varchar: 'string',
};

/** Maps PropertyType → Swagger decorator type */
export const SWAGGER_TYPES: Record<string, string> = {
  array: 'Array',
  bigint: 'Number',
  blob: 'String',
  'blob.long': 'String',
  'blob.medium': 'String',
  'blob.tiny': 'String',
  boolean: 'Boolean',
  char: 'String',
  date: 'String',
  dateTime: 'String',
  decimal: 'Number',
  encrypted: 'String',
  enum: 'String',
  float: 'Number',
  id: 'String',
  int: 'Number',
  json: 'Object',
  jsonb: 'Object',
  manyToMany: '[String]',
  password: 'String',
  secret: 'String',
  smallint: 'Number',
  text: 'String',
  timestamp: 'Number',
  varchar: 'String',
};

/** Maps PropertyType → GraphQL type string */
export const GRAPHQL_TYPES: Record<string, string> = {
  bigint: 'GraphQLInt',
  blob: 'GraphQLString',
  'blob.long': 'GraphQLString',
  'blob.medium': 'GraphQLString',
  'blob.tiny': 'GraphQLString',
  boolean: 'GraphQLBoolean',
  char: 'GraphQLString',
  date: 'GraphQLISODateTime',
  dateTime: 'GraphQLISODateTime',
  decimal: 'GraphQLFloat',
  encrypted: 'GraphQLString',
  enum: 'GraphQLString',
  float: 'GraphQLFloat',
  id: 'ID',
  int: 'GraphQLInt',
  json: 'JSON',
  jsonb: 'JSON',
  manyToMany: '[ID]',
  password: 'GraphQLString',
  secret: 'GraphQLString',
  smallint: 'GraphQLInt',
  text: 'GraphQLString',
  timestamp: 'GraphQLTimestamp',
  varchar: 'GraphQLString',
};

/** Maps PropertyType → dashboard column data type */
export const DASHBOARD_COLUMN_TYPES: Record<string, string> = {
  array: 'STRING',
  bigint: 'NUMBER',
  blob: 'BINARY',
  'blob.long': 'BINARY',
  'blob.medium': 'BINARY',
  'blob.tiny': 'BINARY',
  boolean: 'BOOLEAN',
  char: 'STRING',
  date: 'DATE',
  dateTime: 'DATE',
  decimal: 'NUMBER',
  encrypted: 'STRING',
  enum: 'ENUM',
  float: 'NUMBER',
  id: 'STRING',
  int: 'NUMBER',
  json: 'JSON',
  jsonb: 'JSONB',
  manyToMany: '',
  password: 'STRING',
  secret: 'STRING',
  smallint: 'NUMBER',
  text: 'STRING',
  timestamp: 'TIMESTAMP',
  varchar: 'STRING',
};

/** Whether a PropertyType supports unaccent search */
export const UNACCENT_MAP: Record<string, boolean> = {
  array: false,
  bigint: false,
  blob: false,
  'blob.long': false,
  'blob.medium': false,
  'blob.tiny': false,
  boolean: false,
  char: true,
  date: false,
  dateTime: false,
  decimal: false,
  // encrypted is omitted from the read/search surface entirely, same as
  // secret — the stored ciphertext is non-deterministic, so unaccent search
  // would be dead code for a field the frontend never queries.
  encrypted: false,
  enum: false,
  float: false,
  id: false,
  int: false,
  // Neither json nor jsonb has a Postgres `~~*`/iLike operator (42883).
  // json fixed in T-183; jsonb was deliberately left `true` pending a
  // separate measured incident — that incident is T-208 (iam/tenant.logo),
  // now fixed alongside it.
  json: false,
  jsonb: false,
  manyToMany: false,
  password: false,
  // secret is omitted from the read/search surface entirely (design.md D3) —
  // unaccent search would be dead code for a field the frontend never queries.
  secret: false,
  smallint: false,
  text: true,
  timestamp: false,
  varchar: true,
};

/** Whether a PropertyType value needs quotes in generated code */
export const QUOTATION_TYPES: Record<string, boolean> = {
  bigint: false,
  blob: true,
  'blob.long': true,
  'blob.medium': true,
  'blob.tiny': true,
  boolean: false,
  char: true,
  date: true,
  dateTime: true,
  decimal: false,
  encrypted: true,
  enum: false,
  float: false,
  id: true,
  int: false,
  json: false,
  jsonb: false,
  password: true,
  secret: true,
  smallint: false,
  text: true,
  timestamp: false,
  varchar: true,
};

/**
 * Default lengths per PropertyType. `encrypted` has NO entry: its Drizzle
 * column is always `text`, unbounded — a default length would be meaningless
 * for a column that never uses it.
 */
export const DEFAULT_TYPE_LENGTH: Partial<Record<PropertyType, number>> = {
  bigint: 20,
  char: 127,
  id: 36,
  int: 10,
  password: 255,
  secret: 255,
  smallint: 6,
  varchar: 255,
};

type DrizzleColumnBuilder = (property: Property) => string;

/**
 * Maps `PropertyType` → Drizzle `pgTable` column builder expression, keyed by
 * type (successor of `SEQUELIZE_TYPES`). Each builder receives the FULL
 * property (not a narrowed param) because a Drizzle column bundles the DB
 * field name and its type-specific options in one call — unlike a Sequelize
 * `DataTypes.*` descriptor, which never carried the column name.
 *
 * `enum` is emitted as a plain `varchar` column (no `pgEnum`/CHECK
 * constraint): the allowed values are enforced at the DTO/GraphQL layer, same
 * as the Sequelize incumbent's app-level validation — a native
 * Postgres/Drizzle enum type would need a separate top-level declaration
 * shared across every module referencing it, which is out of scope for a
 * per-module column builder (see design.md D4).
 */
export const DRIZZLE_COLUMNS: Record<string, DrizzleColumnBuilder> = {
  array(property) {
    const opts = property.arrayOptions!;
    const innerProperty: Property = {
      ...property,
      arrayOptions: undefined,
      enumOptions: opts.enumOptions ?? property.enumOptions,
      length: opts.length,
      maxLength: opts.maxLength,
      type: opts.type,
    };
    return `${DRIZZLE_COLUMNS[opts.type](innerProperty)}.array()`;
  },
  bigint: (property) =>
    `bigint('${toSnakeCase(property.name)}', { mode: 'number' })`,
  blob: (property) => `bytea('${toSnakeCase(property.name)}')`,
  'blob.long': (property) => `bytea('${toSnakeCase(property.name)}')`,
  'blob.medium': (property) => `bytea('${toSnakeCase(property.name)}')`,
  'blob.tiny': (property) => `bytea('${toSnakeCase(property.name)}')`,
  boolean: (property) => `boolean('${toSnakeCase(property.name)}')`,
  char(property) {
    const field = toSnakeCase(property.name);
    // A bare char() is Postgres CHAR(1) — silently truncates any value
    // longer than 1 char. Fall back to DEFAULT_TYPE_LENGTH.char instead of
    // emitting an unbounded-looking call that is actually CHAR(1).
    const length = property.length ?? DEFAULT_TYPE_LENGTH.char;
    return `char('${field}', { length: ${length} })`;
  },
  // A `date` is a calendar day: no time-of-day, no timezone. `dateTime` is the
  // instant-bearing type below — the two never emit the same column type.
  date: (property) => `date('${toSnakeCase(property.name)}', { mode: 'string' })`,
  dateTime(property) {
    const field = toSnakeCase(property.name);
    const withTimezone = property.applyTimezone !== false;
    return withTimezone
      ? `timestamp('${field}', { mode: 'string', withTimezone: true })`
      : `timestamp('${field}', { mode: 'string' })`;
  },
  decimal(property) {
    const field = toSnakeCase(property.name);
    // `decimals` is only usable as a [precision, scale] pair — a malformed
    // single-element array must not fall through to a destructured
    // `scale: undefined`, which would emit invalid-looking generated code.
    if (!property.decimals || property.decimals.length !== 2)
      return `numeric('${field}')`;
    const [precision, scale] = property.decimals;
    return `numeric('${field}', { precision: ${precision}, scale: ${scale} })`;
  },
  // encrypted is ALWAYS a text column, regardless of any declared maxLength/
  // length: the ciphertext (wrapped RSA key + IV + auth tag + cipherText, all
  // base64) runs well beyond the plaintext length — a 200-character plaintext
  // yields roughly 655 characters with the 2048-bit key the framework
  // generates, so a varchar of the declared length would truncate or reject
  // every write.
  encrypted: (property) => `text('${toSnakeCase(property.name)}')`,
  enum: (property) => `varchar('${toSnakeCase(property.name)}')`,
  float: (property) => `real('${toSnakeCase(property.name)}')`,
  id: (property) => `uuid('${toSnakeCase(property.name)}')`,
  int: (property) => `integer('${toSnakeCase(property.name)}')`,
  json: (property) => `json('${toSnakeCase(property.name)}')`,
  jsonb: (property) => `jsonb('${toSnakeCase(property.name)}')`,
  password(property) {
    const field = toSnakeCase(property.name);
    // Consistency with varchar's DEFAULT_TYPE_LENGTH fallback — no reason a
    // password column should default to unbounded while varchar defaults to 255.
    const length = property.length ?? DEFAULT_TYPE_LENGTH.password;
    return `varchar('${field}', { length: ${length} })`;
  },
  // secret is a varchar clone with a masked read (design.md D1/D2) — reuses
  // the varchar builder verbatim, never password's (byte-identical Drizzle
  // column to a varchar of the same maxLength; no DB migration, D8).
  secret: (property) => DRIZZLE_COLUMNS.varchar(property),
  smallint: (property) => `smallint('${toSnakeCase(property.name)}')`,
  text: (property) => `text('${toSnakeCase(property.name)}')`,
  timestamp: (property) =>
    `bigint('${toSnakeCase(property.name)}', { mode: 'number' })`,
  varchar(property) {
    const field = toSnakeCase(property.name);
    // Sequelize STRING() without an explicit length is VARCHAR(255) — fall
    // back to the same default instead of emitting an unbounded varchar.
    const length = property.maxLength ?? DEFAULT_TYPE_LENGTH.varchar;
    return `varchar('${field}', { length: ${length} })`;
  },
};

/**
 * Canonical runtime vocabulary of `PropertyType`. Derived from
 * `DRIZZLE_COLUMNS` (which carries exactly the scalar/array types — no
 * `relation`-owning, vestigial `manyToMany`-style keys some OTHER type-keyed
 * maps still carry for historical reasons) plus `'relationship'`, the one
 * `PropertyType` member that never gets a Drizzle column (it IS the relation).
 * `PropertyType` itself is a compile-time-only union — it has no runtime
 * representation — so this Set is the load-bearing single source of truth any
 * externally authored `type` string is checked against.
 *
 * EVERY gate that accepts a `type` from outside the generator MUST consume this
 * Set — `schema-loader.ts` when loading a YAML, `sheets/validators` when
 * pushing to or pulling from Google Sheets. A hand-written copy of the list
 * silently drifts: the sheets one went 5 types stale (`dateTime`, `secret`,
 * `blob.*`) and rejected every module carrying an audit field.
 */
export const VALID_PROPERTY_TYPES: ReadonlySet<string> = new Set([
  'relationship',
  ...Object.keys(DRIZZLE_COLUMNS),
]);

type DtoTypeBuilder = (property?: Property) => string;

export const DTO_TYPES: Record<string, DtoTypeBuilder> = {
  array: (property) => `${DTO_TYPES[property!.arrayOptions!.type]()}[]`,
  bigint: () => 'number',
  blob: () => 'string',
  'blob.long': () => 'string',
  'blob.medium': () => 'string',
  'blob.tiny': () => 'string',
  boolean: () => 'boolean',
  char: () => 'string',
  date: () => 'string',
  dateTime: () => 'string',
  decimal: () => 'number',
  encrypted: () => 'string',
  enum: () => 'string',
  float: () => 'number',
  id: () => 'string',
  int: () => 'number',
  json: () => 'any',
  jsonb: () => 'any',
  manyToMany: () => 'string[]',
  password: () => 'string',
  secret: () => 'string',
  smallint: () => 'number',
  text: () => 'string',
  timestamp: () => 'number',
  varchar: () => 'string',
};

/** The workspace a package installs into: `back` is `backend/`, `front` is `frontend/`. */
export type PackageHalf = 'back' | 'front';

export interface PackageDefinition {
  /**
   * Required, with no default: a missing declaration fails type-checking instead of silently
   * meaning "both". The CLI installs exactly these halves and never probes a template directory
   * to infer one.
   */
  halves: readonly PackageHalf[];
  /**
   * When set, `packageFolder` is a meta-package: the bounded contexts whose business-rule and
   * manual sidecars (`templates/backend/{business-rules,manual}/<bc>`) it installs.
   */
  members?: string[];
  name: string;
  packageFolder: string;
  /**
   * The template trees (`templates/{backend,frontend}/packages/<tree>`) copied, in order, before the
   * installer runs, and the navigation i18n fragments merged (`navigation-i18n/<tree>`). Defaults to
   * `[packageFolder]`. `identity` lists its own tree beside `tools`: the packager publishes one tree
   * per package, while its sidecars stay keyed by bounded context (`members`).
   */
  templateTrees?: string[];
}

/**
 * Single catalog behind `catalyst add [PACKAGE]`. `tools` is an identity member because `o-auth`
 * reads its key-value store at runtime. Every other package is its own entry, never a meta-package,
 * and declares the packages it needs installed first in its installer banner, which the CLI never
 * checks: `production-planning` and `reporting` need `identity`; the supplier-portal packages
 * (`common`, `storage-account`, `automation`, `fiscal`, `sap-integration`,
 * `business-partner-portal`) need `identity` and, per package, `queue-manager` or each other.
 * `storage-account` ships no frontend. `dashboard` needs `identity` (its backend imports IAM) and
 * registers no widget: each widget-publishing package registers its own.
 */
export const PACKAGES: PackageDefinition[] = [
  {
    halves: ['back'],
    name: 'Authorization Code',
    packageFolder: 'authorization-code',
  },
  {
    halves: ['back', 'front'],
    name: 'Automation',
    packageFolder: 'automation',
  },
  {
    halves: ['back', 'front'],
    name: 'Business Partner Portal',
    packageFolder: 'business-partner-portal',
  },
  {
    halves: ['back', 'front'],
    name: 'Common',
    packageFolder: 'common',
  },
  {
    halves: ['back', 'front'],
    name: 'Dashboard',
    packageFolder: 'dashboard',
  },
  {
    halves: ['back', 'front'],
    name: 'Fiscal',
    packageFolder: 'fiscal',
  },
  {
    halves: ['back', 'front'],
    members: ['iam', 'o-auth', 'tools'],
    name: 'Identity (IAM + OAuth + Tools)',
    packageFolder: 'identity',
    templateTrees: ['tools', 'identity'],
  },
  {
    halves: ['back', 'front'],
    name: 'Production Planning',
    packageFolder: 'production-planning',
  },
  {
    halves: ['back', 'front'],
    name: 'Queue Manager',
    packageFolder: 'queue-manager',
  },
  {
    halves: ['back', 'front'],
    name: 'Reporting',
    packageFolder: 'reporting',
  },
  {
    halves: ['back', 'front'],
    name: 'SAP Integration',
    packageFolder: 'sap-integration',
  },
  {
    halves: ['back'],
    name: 'Storage Account',
    packageFolder: 'storage-account',
  },
  {
    halves: ['back', 'front'],
    name: 'Tools',
    packageFolder: 'tools',
  },
];

export const PROPERTY_TYPE = {
  ARRAY: 'array' as const,
  BIGINT: 'bigint' as const,
  BLOB: 'blob' as const,
  BOOLEAN: 'boolean' as const,
  CHAR: 'char' as const,
  DATE: 'date' as const,
  DATE_TIME: 'dateTime' as const,
  DECIMAL: 'decimal' as const,
  ENCRYPTED: 'encrypted' as const,
  ENUM: 'enum' as const,
  FLOAT: 'float' as const,
  ID: 'id' as const,
  INT: 'int' as const,
  JSON: 'json' as const,
  JSONB: 'jsonb' as const,
  PASSWORD: 'password' as const,
  RELATIONSHIP: 'relationship' as const,
  SECRET: 'secret' as const,
  SMALLINT: 'smallint' as const,
  TEXT: 'text' as const,
  TIMESTAMP: 'timestamp' as const,
  VARCHAR: 'varchar' as const,
};

export const RELATIONSHIP_TYPE = {
  MANY_TO_MANY: 'many-to-many' as const,
  MANY_TO_ONE: 'many-to-one' as const,
  NONE: 'none' as const,
  ONE_TO_MANY: 'one-to-many' as const,
  ONE_TO_ONE: 'one-to-one' as const,
};

/** YAML spelling (kebab-case, like every enumerated value of the grammar) to Drizzle's. */
export const REFERENTIAL_ACTION = {
  cascade: 'cascade' as const,
  'no-action': 'no action' as const,
  restrict: 'restrict' as const,
  'set-default': 'set default' as const,
  'set-null': 'set null' as const,
};

export type ReferentialAction = keyof typeof REFERENTIAL_ACTION;

export const GENDER = {
  FEMININE: 'feminine' as const,
  MASCULINE: 'masculine' as const,
};

export const DETAIL_MODE = {
  DIALOG: 'dialog' as const,
  VIEW: 'view' as const,
};

/** Named-token → emitted Tailwind width class for the create/edit dialog. See {@link DialogWidth}. */
export const DIALOG_WIDTH = {
  FULL: 'w-[min(95vw,90rem)]' as const,
  LG: 'w-[min(92vw,56rem)]' as const,
  MD: 'w-[min(92vw,42rem)]' as const,
  SM: 'w-[min(92vw,28rem)]' as const,
  XL: 'w-[min(92vw,72rem)]' as const,
};
