/**
 * Compile-check harness for rendered `.eta` template output (add-i18n-table-codegen
 * change, judgment-day follow-up).
 *
 * The existing codegen test suite only asserts the RENDERED STRING of a
 * template (regex/substring matches) — it never verifies the emitted
 * TypeScript actually *typechecks*. Both judgment-day reviewers compiled the
 * generated `table`-strategy services/handlers in isolation with `tsc --strict`
 * and found real TS errors (TS2322/TS2339/TS2353) that the render-string tests
 * could not catch. This helper reproduces that check inside mocha: it wraps
 * the rendered source in a `ts-morph` `Project` alongside a set of AMBIENT
 * `.d.ts` modules — one per external import boundary the generated file
 * crosses (`@aurorajs.dev/core-back`, `@nestjs/common`, `@nestjs/event-emitter`,
 * `@api/graphql`, the `@app/<bc>/<mod>` module barrel + its `/domain` FieldSchema
 * export) — and runs a REAL typecheck (`getPreEmitDiagnostics`, not
 * `transpileModule`, which never typechecks at all).
 *
 * The `@api/graphql` and `@app/<bc>/<mod>` ambient modules are NOT hand-copied
 * duplicates: they are derived from the SAME fixture schema and the SAME
 * canonical mapper (`getDtoTypeProperty`) the real DTO/GraphQL-SDL templates
 * use, so a future change to a fixture's properties can't silently drift the
 * ambient shape out of sync with what the real templates would emit for that
 * fixture. `@aurorajs.dev/core-back` / `@nestjs/common` are hand-authored
 * static stubs, cross-checked against the real signatures in
 * `aurora-core-back` (`DrizzleCatalystRepository`, `CoreAddI18nConstraintService`,
 * `CoreGetContentLanguageObjectService`, `CoreGetFallbackLangService`) at
 * authoring time — see the design.md D3 refinement note for the source.
 */

import path from 'node:path';
import { Project, ts } from 'ts-morph';

import type { Property } from '../../src/generator/domain/model.ts';

import { buildI18nEmbeddedColumns } from '../../src/generator/domain/i18n-embedded.ts';
import {
  getDtoTypeProperty,
  getPropertyName,
  isAllowProperty,
} from '../../src/generator/domain/property-mappers.ts';
import {
  toCamelCase,
  toKebabCase,
  toPascalCase,
} from '../../src/generator/utils/string-utils.ts';

export interface TypecheckFixtureSchema {
  aggregateName: string;
  aggregateProperties: Property[];
  boundedContextName: string;
  /** Opt-in flag (complete-custom-fields-capability) — drives the `customFieldValues` create-input field and the value-service ambient module below. */
  hasCustomFields?: boolean;
  /** Drives the ambient `IamAccount` stub — the generated handler imports it from `@api/graphql.js` whenever the fixture opts into tenant scoping. */
  hasTenant?: boolean;
  moduleName: string;
  moduleNames: string;
}

/**
 * camelCase field decl, e.g. `name: string;` (required) or `slug?: string | null;`
 * (optional). Under `embedded`, an `isI18n` field's contract key/type is the
 * derived per-locale jsonb map (`labelI18n`, typed `any` — mirrors
 * `DTO_TYPES.jsonb`), NEVER the declared scalar type (design.md D6/D7 of the
 * embedded change) — same divergence the real DTO/GraphQL-SDL templates apply
 * via `it.i18nEmbedded.buildI18nEmbeddedColumns`.
 */
function fieldDecl(
  prop: Property,
  required: boolean,
  i18nStrategy: 'embedded' | 'table',
): string {
  if (prop.isI18n && i18nStrategy !== 'table') {
    const name = buildI18nEmbeddedColumns(prop.name).i18nName;

    return required ? `${name}: any;` : `${name}?: any;`;
  }

  const name = toCamelCase(getPropertyName(prop));
  const tsType = getDtoTypeProperty(prop);

  return required ? `${name}: ${tsType};` : `${name}?: ${tsType} | null;`;
}

/**
 * Ambient `@api/graphql` module for one fixture's aggregate — the read type
 * (`<Aggregate>`) plus the three write inputs (`Create`, `UpdateByIdInput`,
 * bulk `UpdateInput`), mirroring the SAME nullability rules the real
 * `.graphql.eta` SDL template applies (design.md D6): under `table`, an
 * `isI18n` field is a plain scalar (no jsonb map) — it goes through
 * `isAllowProperty` exactly like any other field.
 */
export function buildApiGraphqlAmbient(
  schema: TypecheckFixtureSchema,
  i18nStrategy: 'embedded' | 'table',
): string {
  const bcPascal = toPascalCase(schema.boundedContextName);
  const modPascal = toPascalCase(schema.moduleName);
  const modNamesPascal = toPascalCase(schema.moduleNames);
  const props = schema.aggregateProperties.filter((p) =>
    isAllowProperty(schema.moduleName, p, {
      allowOneToManyRelationShip: true,
      i18nStrategy,
    }),
  );

  // read type: required iff !nullable (matches `<%= !prop.nullable ? '!' : '' %>`), EXCEPT
  // isI18n fields under `table` (design.md D6b): ALWAYS nullable in the OUTPUT, regardless
  // of the YAML nullability — the core-back i18n join is a LEFT JOIN, so a row may have no
  // translation in the requested language. This mirrors what the real `.graphql.eta` read
  // `type` block now emits (no `!` for table+isI18n), which drives the `@api/graphql`
  // codegen to type these as `Maybe<T>` (T | null).
  const readFields = props
    .map((p) =>
      fieldDecl(
        p,
        i18nStrategy === 'table' && p.isI18n ? false : p.nullable !== true,
        i18nStrategy,
      ),
    )
    .join('\n  ');

  // create input: keeps the YAML nullability for EVERY field, including isI18n under table
  // (design.md D6b: the INPUT is NOT relaxed — writing a translation still requires the
  // non-null fields). Mirrors the SDL create input block, where table+isI18n falls through
  // to the generic scalar branch using `<%= !prop.nullable ? '!' : '' %>`.
  // `hasCustomFields` additionally carries `customFieldValues` (the real `.graphql.eta` SDL
  // adds `customFieldValues: [<Bc><Mod>CustomFieldValueInput!]`) — the create handler
  // destructures it off `payload` before the parent service runs.
  const createFields = [
    ...props.map((p) => fieldDecl(p, p.nullable !== true, i18nStrategy)),
    ...(schema.hasCustomFields ? ['customFieldValues: unknown[];'] : []),
  ].join('\n  ');

  // update-by-id input: only the primary key is required, everything else optional
  const updateByIdFields = props
    .map((p) => fieldDecl(p, p.primaryKey === true, i18nStrategy))
    .join('\n  ');

  // bulk update input: nothing required
  const updateFields = props
    .map((p) => fieldDecl(p, false, i18nStrategy))
    .join('\n  ');

  return `
declare module '@api/graphql.js' {
  export interface ${schema.aggregateName} {
  ${readFields}
  }

  export interface ${bcPascal}Create${modPascal}Input {
  ${createFields}
  }

  export interface ${bcPascal}Update${modPascal}ByIdInput {
  ${updateByIdFields}
  }

  export interface ${bcPascal}Update${modNamesPascal}Input {
  ${updateFields}
  }
  ${
    schema.hasTenant
      ? `
  export interface IamAccount {
    id: string;
  }
`
      : ''
  }
}
`;
}

/**
 * Ambient `@app/<bc>/<mod>` module barrel for one fixture — the Drizzle
 * repository class(es) the generated services/handlers inject, typed with
 * the SAME 5 generics the real repository template
 * (`__bounded_context_name__-drizzle-__module_name__.repository.ts.eta`)
 * instantiates `DrizzleCatalystRepository<...>` with. `ModelClass` is left as
 * `Record<string, unknown>` — none of the services/handlers under test read
 * repository lifecycle hooks (`createdAggregateHook`/etc.), only the public
 * CRUD methods, which are generic over `Aggregate`/`CreateInput`/`UpdateByIdInput`/
 * `UpdateInput` — so `ModelClass`'s exact shape is irrelevant here.
 */
export function buildAppModuleAmbient(
  schema: TypecheckFixtureSchema,
  i18nStrategy: 'embedded' | 'table',
  hasI18nProperties: boolean,
): string {
  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);
  const modNamesKebab = toKebabCase(schema.moduleNames);
  const bcPascal = toPascalCase(schema.boundedContextName);
  const modPascal = toPascalCase(schema.moduleName);
  const modNamesPascal = toPascalCase(schema.moduleNames);
  const isI18nTable = i18nStrategy === 'table' && hasI18nProperties;
  const i18nFieldNames = schema.aggregateProperties
    .filter((p) => p.isI18n)
    .map((p) => toCamelCase(getPropertyName(p)));
  const i18nFieldNameUnion = i18nFieldNames
    .map((name) => `'${name}'`)
    .join(' | ');
  const translatedLocalesField = toCamelCase('translated_locales');

  // Mirrors the REAL repository template's generics (judgment-day fix): under `table`,
  // the base row's create()/updateById() calls never see the i18n fields (companion-only)
  // and always carry the server-managed `translatedLocales` column instead.
  const baseCreateInputType = isI18nTable
    ? `Omit<${bcPascal}Create${modPascal}Input, ${i18nFieldNameUnion}> & { ${translatedLocalesField}: string[] }`
    : `${bcPascal}Create${modPascal}Input`;
  const baseUpdateByIdInputType = isI18nTable
    ? `Omit<${bcPascal}Update${modPascal}ByIdInput, ${i18nFieldNameUnion}> & { ${translatedLocalesField}?: string[] }`
    : `${bcPascal}Update${modPascal}ByIdInput`;

  return `
declare module '@app/${bcKebab}/${modKebab}/index.js' {
  import { DrizzleCatalystRepository } from '@aurorajs.dev/core-back';
  import {
    ${schema.aggregateName},
    ${bcPascal}Create${modPascal}Input,
    ${bcPascal}Update${modPascal}ByIdInput,
    ${bcPascal}Update${modNamesPascal}Input,
  } from '@api/graphql.js';

  export declare class ${bcPascal}Drizzle${modPascal}Repository extends DrizzleCatalystRepository<
    Record<string, unknown>,
    ${schema.aggregateName},
    ${baseCreateInputType},
    ${baseUpdateByIdInputType},
    ${bcPascal}Update${modNamesPascal}Input
  > {}

  ${
    isI18nTable
      ? `export declare class ${bcPascal}Drizzle${modPascal}I18nRepository extends DrizzleCatalystRepository<Record<string, unknown>> {}`
      : ''
  }


  /**
   * Peer application-layer services, stubbed permissively (\`...args: unknown[]\`)
   * — this harness compiles one file in isolation at a time; cross-file
   * argument-shape consistency between a handler and the service/handler it
   * calls is already covered by the render-string assertions in
   * \`i18n-table-crud.test.ts\`. Only the RETURN type of the find/find-by-id
   * services is kept precise (\`${schema.aggregateName}\`), because that is
   * exactly what the create/update handlers' read-back flows through.
   */
  export declare class ${bcPascal}Create${modPascal}Service {
    main(...args: unknown[]): Promise<void>;
  }
  export declare class ${bcPascal}Create${modNamesPascal}Service {
    main(...args: unknown[]): Promise<void>;
  }
  export declare class ${bcPascal}Update${modPascal}ByIdService {
    main(...args: unknown[]): Promise<void>;
  }
  export declare class ${bcPascal}Delete${modPascal}ByIdService {
    main(...args: unknown[]): Promise<void>;
  }
  export declare class ${bcPascal}Find${modPascal}Service {
    main(...args: unknown[]): Promise<${schema.aggregateName}>;
  }
  export declare class ${bcPascal}Find${modPascal}ByIdService {
    main(...args: unknown[]): Promise<${schema.aggregateName}>;
  }
  export declare class ${bcPascal}Get${modNamesPascal}Service {
    main(...args: unknown[]): Promise<${schema.aggregateName}[]>;
  }
  export declare class ${bcPascal}Paginate${modNamesPascal}Service {
    main(...args: unknown[]): Promise<import('@aurorajs.dev/core-back').Pagination<${schema.aggregateName}>>;
  }
}

declare module '@app/${bcKebab}/${modKebab}/domain/index.js' {
  export declare const ${schema.aggregateName}FieldSchema: unknown;
}

/*
 * Leaf modules — mirrors the no-own-barrel emission (own-barrel imports close a
 * require cycle and break NestJS DI at boot, measured 2026-08-24): generated
 * services/handlers import these paths, never the module barrel. Each leaf
 * re-exports from the ambient barrel above so the class shapes stay declared
 * in exactly one place.
 */
declare module '@app/${bcKebab}/${modKebab}/infrastructure/drizzle/${bcKebab}-drizzle-${modKebab}.repository.js' {
  export { ${bcPascal}Drizzle${modPascal}Repository } from '@app/${bcKebab}/${modKebab}/index.js';
}
${
  isI18nTable
    ? `declare module '@app/${bcKebab}/${modKebab}/infrastructure/drizzle/${bcKebab}-drizzle-${modKebab}-i18n.repository.js' {
  export { ${bcPascal}Drizzle${modPascal}I18nRepository } from '@app/${bcKebab}/${modKebab}/index.js';
}`
    : ''
}
declare module '@app/${bcKebab}/${modKebab}/application/create/${bcKebab}-create-${modKebab}.service.js' {
  export { ${bcPascal}Create${modPascal}Service } from '@app/${bcKebab}/${modKebab}/index.js';
}
declare module '@app/${bcKebab}/${modKebab}/application/create/${bcKebab}-create-${modNamesKebab}.service.js' {
  export { ${bcPascal}Create${modNamesPascal}Service } from '@app/${bcKebab}/${modKebab}/index.js';
}
declare module '@app/${bcKebab}/${modKebab}/application/update/${bcKebab}-update-${modKebab}-by-id.service.js' {
  export { ${bcPascal}Update${modPascal}ByIdService } from '@app/${bcKebab}/${modKebab}/index.js';
}
declare module '@app/${bcKebab}/${modKebab}/application/delete/${bcKebab}-delete-${modKebab}-by-id.service.js' {
  export { ${bcPascal}Delete${modPascal}ByIdService } from '@app/${bcKebab}/${modKebab}/index.js';
}
declare module '@app/${bcKebab}/${modKebab}/application/find/${bcKebab}-find-${modKebab}.service.js' {
  export { ${bcPascal}Find${modPascal}Service } from '@app/${bcKebab}/${modKebab}/index.js';
}
declare module '@app/${bcKebab}/${modKebab}/application/find/${bcKebab}-find-${modKebab}-by-id.service.js' {
  export { ${bcPascal}Find${modPascal}ByIdService } from '@app/${bcKebab}/${modKebab}/index.js';
}
declare module '@app/${bcKebab}/${modKebab}/application/get/${bcKebab}-get-${modNamesKebab}.service.js' {
  export { ${bcPascal}Get${modNamesPascal}Service } from '@app/${bcKebab}/${modKebab}/index.js';
}
declare module '@app/${bcKebab}/${modKebab}/application/paginate/${bcKebab}-paginate-${modNamesKebab}.service.js' {
  export { ${bcPascal}Paginate${modNamesPascal}Service } from '@app/${bcKebab}/${modKebab}/index.js';
}
`;
}

/**
 * Static ambient stub for `@aurorajs.dev/core-back` — cross-checked against
 * the real `aurora-core-back` sources at authoring time:
 * `infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.ts`
 * (5-generic `DrizzleCatalystRepository`, method signatures),
 * `infrastructure/i18n/core-add-i18n-constraint.service.ts` (`.add()`),
 * `infrastructure/i18n/core-get-content-language-object.service.ts` (`.get()`),
 * `domain/services/core-get-fallback-lang.service.ts` (`.get<T>()`),
 * `domain/shared/uuid.ts` (`Uuid.generate()`), `domain/types/aurora.types.ts`
 * (`HandlerMeta`, `LiteralObject`), and `domain/services/core-i18n-embedded.service.ts`
 * (`CoreI18nEmbeddedService` — emit-embedded-i18n-locale-validation change,
 * briefings/aurora-core-back.md §3, already implemented and published for
 * this dev loop).
 */
/**
 * Exported (not just module-private) so `i18n-ambient-stub-sync.test.ts` can
 * parse this exact string and assert its `CoreI18nEmbeddedService` method
 * names against a hardcoded expected list — see the sync-rule doc-comment
 * above that class declaration.
 */
export const CORE_BACK_AMBIENT = `
declare module '@aurorajs.dev/core-back' {
  export type LiteralObject = Record<string, any>;

  /**
   * Mirrors the real \`WhereLeaf\` shape (\`aurora-core-back\`
   * \`domain/persistence/query-dsl/query-statement.ts\`) — a where-clause FIELD
   * value is ALWAYS an operator object (\`{ eq: value }\`, \`{ in: [values] }\`,
   * ...), NEVER a bare scalar. The previous \`Record<string, unknown>\` ambient
   * was too loose to catch a raw-scalar \`where\` value (e.g. \`{ id: id }\`
   * instead of \`{ id: { eq: id } }\`) — a real bug the judgment-day review
   * found in the create/delete-by-id table-strategy templates (TS2322 against
   * the real DSL types, silently accepted here before this tightening).
   */
  export interface WhereLeaf {
    iLike?: string;
    eq?: unknown;
    ne?: unknown;
    gt?: unknown;
    gte?: unknown;
    lt?: unknown;
    lte?: unknown;
    in?: unknown[];
    notIn?: unknown[];
    between?: [unknown, unknown];
    isNull?: boolean;
    contains?: unknown;
    overlap?: unknown;
  }

  export interface WhereClause {
    [field: string]: WhereLeaf | WhereClause;
  }

  export interface QueryStatement {
    where?: WhereClause;
    relations?: Record<string, unknown>;
    order?: unknown;
    limit?: number;
    offset?: number;
    aggregation?: unknown;
  }

  export interface HandlerMeta {
    timezone?: string;
    repositoryOptions?: LiteralObject;
    meta?: Record<string, unknown>;
  }

  export declare class Pagination<Aggregate> {
    total: number;
    count: number;
    rows: Aggregate[];
  }

  export declare abstract class DrizzleCatalystRepository<
    ModelClass extends object = Record<string, unknown>,
    Aggregate extends Record<string, any> = Record<string, any>,
    CreateInput extends Record<string, any> = Aggregate,
    UpdateByIdInput extends Record<string, any> = Aggregate,
    UpdateInput extends Record<string, any> = Aggregate,
  > {
    find(options?: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
    }): Promise<Aggregate | null>;

    findById(
      id: string | undefined,
      options?: {
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        findArguments?: LiteralObject;
      },
    ): Promise<Aggregate | null>;

    get(options?: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
    }): Promise<Aggregate[]>;

    paginate(options?: {
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
    }): Promise<Pagination<Aggregate>>;

    create(
      aggregate: CreateInput,
      options?: {
        createOptions?: LiteralObject;
        dataFactory?: (aggregate: CreateInput) => LiteralObject;
        finderQueryStatement?: (aggregate: CreateInput) => QueryStatement;
      },
    ): Promise<void>;

    insert(
      aggregates: CreateInput[],
      options?: {
        insertOptions?: LiteralObject;
        dataFactory?: (aggregate: CreateInput) => LiteralObject;
      },
    ): Promise<void>;

    updateById(
      aggregate: UpdateByIdInput,
      options?: {
        updateByIdOptions?: LiteralObject;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        dataFactory?: (aggregate: UpdateByIdInput) => LiteralObject;
        findArguments?: LiteralObject;
      },
    ): Promise<void>;

    update(
      aggregate: UpdateInput,
      options?: {
        updateOptions?: LiteralObject;
        queryStatement?: QueryStatement;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        dataFactory?: (aggregate: UpdateInput) => LiteralObject;
      },
    ): Promise<void>;

    deleteById(
      id: string | undefined,
      options?: {
        deleteOptions?: LiteralObject;
        constraint?: QueryStatement;
        handlerMeta?: HandlerMeta;
        findArguments?: LiteralObject;
      },
    ): Promise<void>;

    delete(options?: {
      deleteOptions?: LiteralObject;
      queryStatement?: QueryStatement;
      constraint?: QueryStatement;
      handlerMeta?: HandlerMeta;
    }): Promise<void>;
  }

  export declare class Uuid {
    static generate(seed?: string): string;
    static validate(uuid: string): boolean;
  }

  /**
   * DI token + minimal execution surface for the Drizzle connection — mirrors
   * \`infrastructure/persistence/drizzle/drizzle-config.module.ts\` (token) and
   * \`infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts\`
   * (\`DrizzleDatabaseLike\`). Only \`transaction\` is exercised by the
   * \`hasCustomFields\` create/update handlers under test.
   */
  export declare const DRIZZLE_CONNECTION: string;

  export interface DrizzleDatabaseLike {
    transaction?: (callback: (tx: DrizzleDatabaseLike) => Promise<unknown>) => Promise<unknown>;
  }

  export interface CoreLangObject {
    id: string;
    iso6392: string;
    iso6393: string;
    ietf: string;
  }

  export declare class CoreGetContentLanguageObjectService {
    get(contentLanguage: string): Promise<CoreLangObject | undefined>;
  }

  export declare abstract class CoreGetFallbackLangService {
    abstract get<T = unknown>(): Promise<T>;
  }

  export declare class CoreAddI18nConstraintService {
    add(
      constraint: QueryStatement | undefined,
      i18NRelation: string,
      contentLanguage: string,
      options?: { searchKeyLang?: string; defineDefaultLanguage?: boolean },
    ): Promise<QueryStatement>;

    rewriteI18nFieldReferences(
      statements: { queryStatement?: QueryStatement; constraint?: QueryStatement },
      i18nRelationPath: string,
      i18nFieldNames: string[],
      contentLanguage: string,
    ): Promise<{ queryStatement?: QueryStatement; constraint?: QueryStatement }>;
  }

  /**
   * Framework service for the \`embedded\` i18n strategy
   * (emit-embedded-i18n-locale-validation change, briefings/aurora-core-back.md
   * §3) — validates locale keys against the active-language catalog and
   * recomputes the derived \`search_text\`/\`translated_locales\` columns.
   *
   * AUTHORITATIVE SOURCE (fresh-context review finding #5 — sync-drift risk):
   * this ambient stub is a HAND-MAINTAINED copy of the real class at
   * \`aurora-core-back/src/domain/services/core-i18n-embedded.service.ts\`
   * (sibling repo, NOT read at test time — no cross-repo file access from
   * this harness). There is no automated sync between the two. SYNC RULE:
   * whenever the real service's public method signatures change (add,
   * rename, remove, change parameter/return types), update this stub in the
   * SAME change, and update the hardcoded method-name list asserted by
   * \`test/codegen/backend/i18n-ambient-stub-sync.test.ts\` — that test
   * cannot detect real drift (it only compares this stub against itself),
   * but it forces a conscious edit of both whenever a method name changes.
   */
  export declare class CoreI18nEmbeddedService {
    assertActiveLocales(
      map: Record<string, string> | null | undefined,
      fieldName?: string,
    ): Promise<void>;
    computeSearchText(map: Record<string, string> | null | undefined): string;
    computeTranslatedLocales(
      map: Record<string, string> | null | undefined,
    ): string[];
    resolveLabel(
      map: Record<string, string> | null | undefined,
      requestedLocale: string,
      translatedLocales?: string[] | null,
    ): string;
  }

  export declare function ApplySchema(schema: unknown): MethodDecorator;
  export declare function Format(schema: unknown): MethodDecorator;
  export interface EmitEventOptions {
    returnInputPayload?: boolean;
    payloadIndex?: number;
  }

  export declare function EmitEvent(eventName: string, options?: EmitEventOptions): MethodDecorator;
  export declare function Timezone(): ParameterDecorator;
  export declare function ContentLanguage(): ParameterDecorator;

  export declare class Obj {
    static removeUndefined(data: LiteralObject): LiteralObject;
    static diff(a: LiteralObject, b: LiteralObject): LiteralObject;
    static deepMapKeys(data: unknown, fn: (key: string) => string): unknown;
  }
}
`;

/** Static ambient stub for `@nestjs/common` — only the symbols the generated CRUD layer uses. */
const NESTJS_COMMON_AMBIENT = `
declare module '@nestjs/common' {
  export declare function Injectable(): ClassDecorator;
  export declare function Inject(token?: unknown): ParameterDecorator & PropertyDecorator;
  export declare class BadRequestException extends Error {
    constructor(...args: unknown[]);
  }
  export declare class ConflictException extends Error {
    constructor(...args: unknown[]);
  }
  export declare class NotFoundException extends Error {
    constructor(...args: unknown[]);
  }
}
`;

/** Static ambient stub for `@nestjs/event-emitter` — only `EventEmitter2` (injected, never called directly by our templates). */
const NESTJS_EVENT_EMITTER_AMBIENT = `
declare module '@nestjs/event-emitter' {
  export declare class EventEmitter2 {
    emit(event: string, ...values: unknown[]): boolean;
  }
}
`;

export interface TypecheckOptions {
  hasI18nProperties: boolean;
  i18nStrategy: 'embedded' | 'table';
  /** Fixture schema the source was rendered against (drives the ambient `@api/graphql` / `@app/...` modules). */
  schema: TypecheckFixtureSchema;
  /** Rendered TypeScript source under test. */
  source: string;
}

/**
 * Typechecks `options.source` (a single rendered `.eta` output file) in
 * isolation against the ambient modules above, using a REAL typechecking
 * program (`ts.Program` via `ts-morph`, not `transpileModule` — which skips
 * type analysis and would never catch TS2339/TS2353/TS2305). Returns the
 * diagnostics for the rendered file only (ambient `.d.ts` fixtures are
 * expected to be diagnostic-free by construction and are excluded from the
 * result).
 *
 * COMPILER OPTIONS — deliberately `strict: true` WITH `strictNullChecks: false`,
 * matching the REAL consumer project (`aurora-catalyst/backend/tsconfig.json`,
 * which sets `strict: false` + `strictNullChecks: false`). Rationale: the
 * generated read services (`find`/`find-by-id`) declare `Promise<Aggregate>`
 * but return `repository.findById(...)`, which is `Aggregate | null` in
 * core-back — for EVERY aggregate (embedded, plain, table alike), not an i18n
 * concern. That mismatch is a real-but-orthogonal characteristic of the
 * generated backend, harmless because the consumer compiles with
 * `strictNullChecks: false`; enforcing it here would apply a bar the generated
 * code was never written to meet and would force sweeping, out-of-scope changes
 * to non-i18n handlers. Keeping the REST of `strict` on retains the teeth that
 * actually catch this change's regressions: TS2339 (property does not exist —
 * the `translated_locales` read bug), TS2353 (excess property — the
 * `translated_locales` write bug), TS2305 (missing export — the create/update
 * re-join wiring), and TS7006 (implicit any). The i18n nullable-OUTPUT contract
 * (design.md D6b) is proven separately by render-string assertions in
 * `i18n-table-typecheck.test.ts`, not by null-flow analysis.
 */
export function typecheckRendered(options: TypecheckOptions): ts.Diagnostic[] {
  const project = new Project({
    compilerOptions: {
      esModuleInterop: true,
      experimentalDecorators: true,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      skipLibCheck: true,
      strict: true,
      // see the doc-comment above — align the null axis with the real consumer;
      // the generated read-service return-type mismatch is orthogonal to i18n.
      strictNullChecks: false,
      target: ts.ScriptTarget.ES2022,
      useUnknownInCatchVariables: false,
    },
    useInMemoryFileSystem: true,
  });

  const ambient = [
    CORE_BACK_AMBIENT,
    NESTJS_COMMON_AMBIENT,
    NESTJS_EVENT_EMITTER_AMBIENT,
    buildApiGraphqlAmbient(options.schema, options.i18nStrategy),
    buildAppModuleAmbient(
      options.schema,
      options.i18nStrategy,
      options.hasI18nProperties,
    ),
  ].join('\n');

  project.createSourceFile('/ambient.d.ts', ambient);

  // The `hasCustomFields` create/update handlers import their per-module value service via a
  // RELATIVE specifier (`../custom-field-value/<bc>-<mod>-custom-field-value.service.js`), not
  // an aliased `@app/...` path — relative imports resolve to an actual file, they are never
  // matched by a `declare module '<literal>'` block the way the aliased ambient modules above
  // are. `/rendered-under-test.ts` stands in for the real file's location
  // (`@app/<bc>/<mod>/application/create/...`), so the specifier resolves the same way `path`
  // resolves it from a file at the in-memory project's root.
  if (options.schema.hasCustomFields) {
    const bcKebab = toKebabCase(options.schema.boundedContextName);
    const modKebab = toKebabCase(options.schema.moduleName);
    const bcPascal = toPascalCase(options.schema.boundedContextName);
    const modPascal = toPascalCase(options.schema.moduleName);
    const servicePath = path.resolve(
      '/',
      `../custom-field-value/${bcKebab}-${modKebab}-custom-field-value.service.ts`,
    );

    project.createSourceFile(
      servicePath,
      `export declare class ${bcPascal}${modPascal}CustomFieldValueService {
  save(
    itemId: string,
    submissions: readonly unknown[] | null | undefined,
    mode: 'create' | 'update',
    repositoryOptions: Record<string, unknown>,
  ): Promise<void>;
}
`,
    );
  }

  const targetFile = project.createSourceFile(
    '/rendered-under-test.ts',
    options.source,
  );

  const diagnostics = project.getPreEmitDiagnostics();

  return diagnostics
    .map((d) => d.compilerObject)
    .filter((d) => d.file?.fileName === targetFile.getFilePath());
}

/** Pretty-prints diagnostics for assertion failure messages. */
export function formatDiagnostics(diagnostics: ts.Diagnostic[]): string {
  return diagnostics
    .map((d) => {
      const message = ts.flattenDiagnosticMessageText(d.messageText, '\n');
      const position =
        d.file && d.start !== undefined
          ? (() => {
              const { character, line } = d.file.getLineAndCharacterOfPosition(
                d.start!,
              );
              return `${line + 1}:${character + 1}`;
            })()
          : '?';

      return `[TS${d.code}] ${position} ${message}`;
    })
    .join('\n');
}
