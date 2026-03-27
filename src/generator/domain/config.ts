import type { Property, PropertyType } from './model.js';

// ─── Container Paths ────────────────────────────────────────────────

export const FRONT_APPS_CONTAINER = '@apps';
export const FRONT_TYPES_PATH = '@src/app/aurora.types';

export const APP_CONTAINER = '@app';
export const API_CONTAINER = '@api';
export const DASHBOARD_CONTAINER = 'app/modules/admin/apps';
export const ADMIN_CONTAINER = 'app/modules/admin';
export const DASHBOARD_TRANSLATIONS = 'public/i18n';
export const AURORA_CORE_COMMON = '@aurorajs.dev/core-common';
export const AURORA_CORE_BACK = '@aurorajs.dev/core-back';
export const AURORA_CORE_FRONT = '@aurorajs.dev/core-front';
export const AURORA_LOCAL_PACKAGE = '@aurora';
export const SCHEMA_DEFINITION_EXTENSION = '.aurora.yaml';
export const CONFIG_YAML_VERSION = '0.0.1';
export const LOCK_JSON_VERSION = '0.0.1';

// ─── Well-Known Fields ──────────────────────────────────────────────

export const TIMESTAMP_FIELDS = ['createdAt', 'updatedAt', 'deletedAt'];
export const DELETED_AT_FIELD = ['deletedAt'];

// ─── File Tags (SHA1 hashes of sentinel lines) ─────────────────────

export const FILE_TAGS = {
  ignoredFile: '8ca93fe73cc6e48cde17e74342122d3b86210ff5',
  ignoredGraphQLFile: '03b1aa4e5de61b13327591869a4c96d5f82de70c',
  ignoredHtmlFile: '4e6c548816bc0b2087633182f1e7e0f75ecba428',
} as const;

// ─── Generation Settings ────────────────────────────────────────────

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
  'backend/@api/__bounded_context_name__.module.ts',
  'backend-lite/@app/index.ts',
  'backend-lite/@api/__bounded_context_name__.module.ts',
  'frontend/module/__bounded_context_name__.navigation.ts',
  'frontend/module/__bounded_context_name__.module.ts',
  'frontend/module/__bounded_context_name__.routes.ts',
  'frontend/module/index.ts',
  'frontend/module-translations/en.json',
  'frontend/module-translations/es.json',
];

// ─── Type Equivalence Maps ──────────────────────────────────────────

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
  smallint: 'number',
  text: 'string',
  timestamp: 'string',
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
  smallint: 'number',
  text: 'string',
  timestamp: 'string',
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
  smallint: 'Number',
  text: 'String',
  timestamp: 'String',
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
  decimal: false,
  encrypted: false,
  enum: false,
  float: false,
  id: false,
  int: false,
  json: true,
  jsonb: true,
  manyToMany: false,
  password: false,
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
  decimal: false,
  encrypted: true,
  enum: false,
  float: false,
  id: true,
  int: false,
  json: false,
  jsonb: false,
  password: true,
  smallint: false,
  text: true,
  timestamp: true,
  varchar: true,
};

/** Default lengths per PropertyType */
export const DEFAULT_TYPE_LENGTH: Partial<Record<PropertyType, number>> = {
  bigint: 20,
  char: 127,
  id: 36,
  int: 10,
  password: 255,
  smallint: 6,
  varchar: 255,
};

// ─── Sequelize Type Builders ────────────────────────────────────────

function getPropertyStringEnumOptions(property: Property): string {
  const options = property.enumOptions ?? property.arrayOptions?.enumOptions;
  return options?.map((o) => `'${o.trim().toUpperCase()}'`).join(',') ?? '';
}

type SequelizeTypeBuilder = (param: unknown) => string;

export const SEQUELIZE_TYPES: Record<string, SequelizeTypeBuilder> = {
  array(param) {
    const opts = param as { type: string };
    return `DataTypes.ARRAY(${SEQUELIZE_TYPES[opts.type](opts)})`;
  },
  bigint: () => 'DataTypes.BIGINT',
  blob: () => 'DataTypes.BLOB',
  'blob.long': () => "DataTypes.BLOB('long')",
  'blob.medium': () => "DataTypes.BLOB('medium')",
  'blob.tiny': () => "DataTypes.BLOB('tiny')",
  boolean: () => 'DataTypes.BOOLEAN',
  char: (length) => `DataTypes.CHAR(${String(length)})`,
  date: () => 'DataTypes.DATE',
  decimal: (decimals) =>
    `DataTypes.DECIMAL(${(decimals as number[]).join(',')})`,
  encrypted: () => 'DataTypes.TEXT',
  enum: (prop) =>
    `DataTypes.ENUM(${getPropertyStringEnumOptions(prop as Property)})`,
  float: () => 'DataTypes.FLOAT',
  id: () => 'DataTypes.UUID',
  int: () => 'DataTypes.INTEGER',
  json: () => 'DataTypes.JSON',
  jsonb: () => 'DataTypes.JSONB',
  password: (length) => `DataTypes.STRING(${String(length)})`,
  smallint: () => 'DataTypes.SMALLINT',
  text: () => 'DataTypes.TEXT',
  timestamp: () => 'DataTypes.DATE',
  varchar(prop) {
    const p = prop as Property;
    return `DataTypes.STRING(${p.maxLength ? String(p.maxLength) : ''})`;
  },
};

// ─── DTO Type Builders ──────────────────────────────────────────────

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
  smallint: () => 'number',
  text: () => 'string',
  timestamp: () => 'string',
  varchar: () => 'string',
};

// ─── Available Packages ─────────────────────────────────────────────

export interface PackageDefinition {
  name: string;
  packageFolder: string;
}

export const BACK_PACKAGES: PackageDefinition[] = [
  { name: 'Auditing', packageFolder: 'auditing' },
  { name: 'Common', packageFolder: 'common' },
  { name: 'IAM', packageFolder: 'iam' },
  { name: 'MCP', packageFolder: 'mcp' },
  { name: 'Message', packageFolder: 'message' },
  { name: 'MS Email', packageFolder: 'ms-email' },
  { name: 'MS Entra ID', packageFolder: 'ms-entra-id' },
  { name: 'O-Auth', packageFolder: 'o-auth' },
  { name: 'Queue Manager', packageFolder: 'queue-manager' },
  { name: 'Storage Account', packageFolder: 'storage-account' },
  { name: 'Storage Account Azure', packageFolder: 'storage-account-azure' },
  { name: 'Support', packageFolder: 'support' },
  { name: 'Tools', packageFolder: 'tools' },
  { name: 'WhatsApp', packageFolder: 'whatsapp' },
];

export const FRONT_PACKAGES: PackageDefinition[] = [
  { name: 'Auditing', packageFolder: 'auditing' },
  { name: 'Common', packageFolder: 'common' },
  { name: 'IAM', packageFolder: 'iam' },
  { name: 'Message', packageFolder: 'message' },
  { name: 'O-Auth', packageFolder: 'o-auth' },
  { name: 'Queue Manager', packageFolder: 'queue-manager' },
  { name: 'Screen Recording', packageFolder: 'screen-recording' },
  { name: 'Search Engine', packageFolder: 'search-engine' },
  { name: 'Settings', packageFolder: 'settings' },
  { name: 'Support', packageFolder: 'support' },
  { name: 'Tools', packageFolder: 'tools' },
];

export const BACK_LITE_PACKAGES: PackageDefinition[] = [
  { name: 'Authorization Code', packageFolder: 'authorization-code' },
];

// ─── Type Constants (for template comparisons) ──────────────────────

export const propertyType = {
  ARRAY: 'array' as const,
  BIGINT: 'bigint' as const,
  BLOB: 'blob' as const,
  BOOLEAN: 'boolean' as const,
  CHAR: 'char' as const,
  DATE: 'date' as const,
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
  SMALLINT: 'smallint' as const,
  TEXT: 'text' as const,
  TIMESTAMP: 'timestamp' as const,
  VARCHAR: 'varchar' as const,
};

export const relationshipType = {
  MANY_TO_MANY: 'many-to-many' as const,
  MANY_TO_ONE: 'many-to-one' as const,
  NONE: 'none' as const,
  ONE_TO_MANY: 'one-to-many' as const,
  ONE_TO_ONE: 'one-to-one' as const,
};

// ─── Template Aliases (camelCase) ────────────────────────────────────

export const frontAppsContainer = FRONT_APPS_CONTAINER;
export const frontTypesPath = FRONT_TYPES_PATH;
export const apiContainer = API_CONTAINER;
export const appContainer = APP_CONTAINER;
export const auroraCoreCommon = AURORA_CORE_COMMON;
export const auroraCoreBack = AURORA_CORE_BACK;
export const auroraCoreFront = AURORA_CORE_FRONT;
export const auroraLocalPackage = AURORA_LOCAL_PACKAGE;
