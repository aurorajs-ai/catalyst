/**
 * Code-generation manager functions — TypeScript ports of the Handlebars helpers:
 * importManager, constructorInjectorManager, returnTypeManager, indexesManager, variablesInjectorManager.
 */

import crypto from 'node:crypto';

import type {
    ConstructorInjectionStatement,
    ImportStatement,
    Property,
    ReturnTypeStatement,
    VariableInjectionStatement,
} from '../domain/model.ts';

import { toCamelCase, toSnakeCase } from './string-utils.ts';

export interface ImportManagerOptions {
    commandType?: 'export' | 'import';
    imports: ImportStatement[];
    sortImportedClasses?: boolean;
    sortImports?: boolean;
}

/**
 * Group imports by path, deduplicate items, sort, return formatted import/export string.
 * The path is never touched (no suffix added, removed or inferred) — the call site MUST
 * already declare the full ESM specifier (golden rule 1: the template declares, this never guesses).
 */
export function importManager({
    commandType = 'import',
    imports = [],
    sortImportedClasses = true,
    sortImports = true,
}: ImportManagerOptions): string {
    const grouped = new Map<string, ImportStatement[]>();
    for (const imp of imports) {
        const existing = grouped.get(imp.path);
        if (existing) {
            existing.push(imp);
        } else {
            grouped.set(imp.path, [imp]);
        }
    }

    const paths = [...grouped.keys()];
    if (sortImports) {
        paths.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    }

    let response = '';
    for (const importPath of paths) {
        const pathImports = grouped.get(importPath)!;
        const masterImport = pathImports[0];

        const importsItems: string[] = [];
        for (const { items } of pathImports) {
            if (Array.isArray(items)) {
                for (const item of items) {
                    if (!importsItems.includes(item)) importsItems.push(item);
                }
            } else if (!importsItems.includes(items)) {
                importsItems.push(items);
            }
        }

        if (sortImportedClasses) {
            importsItems.sort((a, b) =>
                a.toLowerCase().localeCompare(b.toLowerCase()),
            );
        }

        if (masterImport.defaultImport) {
            response += `${commandType} ${importsItems[0]} from '${importPath}';\n`;
        } else if (masterImport.oneRowByItem) {
            response += `${commandType} {\n`;
            for (const item of importsItems) {
                response += `    ${item},\n`;
            }

            response += `} from '${importPath}';\n`;
        } else {
            response += `${commandType} { ${importsItems.join(', ')} } from '${importPath}';\n`;
        }
    }

    // Leading newline separates imports from preceding content (e.g. JSDoc) when slurp tags
    // (<%_ _%>) consume whitespace in templates.
    return response ? '\n' + response : response;
}

export interface ConstructorInjectorManagerOptions {
    injections: ConstructorInjectionStatement[];
    nTabulations?: number;
    sortInjections?: boolean;
}

/** Deduplicate by variableName, sort, return formatted constructor parameters string. */
export function constructorInjectorManager({
    injections = [],
    nTabulations = 2,
    sortInjections = true,
}: ConstructorInjectorManagerOptions): string {
    const tabulation = '    ';
    const deduped: ConstructorInjectionStatement[] = [];

    for (const injection of injections) {
        if (!deduped.some((d) => d.variableName === injection.variableName)) {
            deduped.push({
                ...injection,
                readonly: injection.readonly ?? true,
                scope: injection.scope ?? 'private',
            });
        }
    }

    if (sortInjections) {
        deduped.sort((a, b) =>
            a.variableName.toLowerCase().localeCompare(b.variableName.toLowerCase()),
        );
    }

    let response = '';
    for (const [i, inj] of deduped.entries()) {
        const readonlyStr = inj.readonly ? 'readonly ' : '';
        response += `${tabulation.repeat(nTabulations)}${inj.scope} ${readonlyStr}${inj.variableName}: ${inj.className},`;
        if (i !== deduped.length - 1) response += '\n';
    }

    return response;
}

export interface ReturnTypeManagerOptions {
    nTabulations?: number;
    returnTypes: ReturnTypeStatement[];
    sortReturnTypes?: boolean;
}

/** Deduplicate, sort, return formatted type declarations string. */
export function returnTypeManager({
    nTabulations = 1,
    returnTypes = [],
    sortReturnTypes = true,
}: ReturnTypeManagerOptions): string {
    const tabulation = '    ';
    const deduped: ReturnTypeStatement[] = [];

    for (const rt of returnTypes) {
        if (!deduped.some((d) => d.variableName === rt.variableName)) {
            deduped.push(rt);
        }
    }

    if (sortReturnTypes) {
        deduped.sort((a, b) =>
            a.variableName.toLowerCase().localeCompare(b.variableName.toLowerCase()),
        );
    }

    let response = '';
    for (const [i, rt] of deduped.entries()) {
        response += `${tabulation.repeat(nTabulations)}${rt.variableName}: ${rt.className};`;
        if (i !== deduped.length - 1) response += '\n';
    }

    return response;
}

/** Postgres identifier length limit (applies to index names, among others). */
const POSTGRES_IDENTIFIER_MAX_LENGTH = 63;

export interface IndexesManagerOptions {
    indexProperties: Property[];
    isI18n?: boolean;
    /**
     * Physical (snake_case-able) table name the indexes belong to. Required so
     * default index names can be qualified per-table — Postgres index names
     * share a single namespace PER SCHEMA, not per table, so two tables both
     * emitting a default `row_id_key`/`row_id_idx` collide
     * (`relation "row_id_key" already exists`). See indexesManager JSDoc.
     */
    tableName: string;
}

/** Hex characters of the SHA-256 digest kept by {@link shortenIdentifier} (owner decision, T-163 addendum). */
const SHORTENED_IDENTIFIER_HASH_LENGTH = 10;

/**
 * Deterministically shortens a Postgres identifier that exceeds `maxLength`
 * (default the 63-char Postgres limit): a readable prefix of the FULL
 * original name, an underscore separator, and a {@link SHORTENED_IDENTIFIER_HASH_LENGTH}-hex-char
 * SHA-256 digest of the FULL original name (never of the truncated prefix —
 * hashing only the prefix would let two names that merely share their first
 * N characters collapse onto the same shortened value, which is the exact
 * incident this function replaces: plain `.slice(0, 63)` truncation silently
 * collided two differently-suffixed long names on the same table).
 *
 * A name that already fits is returned byte-identical — this is a strict
 * no-op below the limit, so every existing short name (the overwhelming
 * majority) is untouched. Same input always produces the same output; two
 * DIFFERENT full names collide only in the astronomically unlikely case of a
 * genuine SHA-256 collision within the kept hex prefix — `indexesManager`
 * still guards that case with a thrown Error, same as any other duplicate.
 *
 * Mirrors the shape drizzle-kit itself uses for generated FK constraint names
 * (a short opaque id, never a hopeful truncation) — see the `*_fkey` names in
 * any generated `migration.sql`.
 */
export function shortenIdentifier(
    name: string,
    maxLength: number = POSTGRES_IDENTIFIER_MAX_LENGTH,
): string {
    if (name.length <= maxLength) return name;

    const hash = crypto
        .createHash('sha256')
        .update(name)
        .digest('hex')
        .slice(0, SHORTENED_IDENTIFIER_HASH_LENGTH);
    const prefixLength = maxLength - SHORTENED_IDENTIFIER_HASH_LENGTH - 1; // -1 for the '_' separator

    return `${name.slice(0, prefixLength)}_${hash}`;
}

/**
 * Generate Drizzle `index()`/`uniqueIndex()` builder calls from `Property[]`
 * (successor of the Sequelize `@Table` `indexes:` array emission). Each entry
 * is a standalone expression meant to sit inside a `pgTable` third-argument
 * callback: `(table) => [ <entry>, <entry>, ... ]`.
 *
 * The index NAME is snake_case (a DB identifier). When `indexName` is not
 * specified it defaults to `<tableName>_<field(s)>` — qualified with the
 * table name because Postgres index names are unique PER SCHEMA, not per
 * table: two tables both emitting the old unqualified default (`row_id_key`)
 * collided at migration time (`relation "row_id_key" already exists`). When
 * `indexName` IS specified it is used verbatim (snake_cased), un-qualified —
 * the author took ownership of collision-avoidance.
 *
 * The `.on(table.<field>)` accessors stay camelCase — they are JS property
 * access into the pgTable object, not DB identifiers.
 *
 * ANY resolved name (qualified default AND explicit `indexName`) exceeding
 * Postgres' 63-char identifier limit is shortened deterministically by
 * {@link shortenIdentifier} — no warning, no YAML escape hatch: the shortened
 * name is a pure function of the full original name, so it is reproducible
 * and requires no author action. If two index names on the SAME table still
 * resolve to the same value — same field set indexed twice, duplicated
 * explicit `indexName`s, or (astronomically unlikely) a genuine hash
 * collision — generation fails with a thrown Error: better to fail at
 * `generate` time than at migration/`CREATE INDEX` time.
 */
/**
 * Trailing `i18n`/`_i18n` suffix (case-insensitive) on a physical table
 * name, e.g. `common_country_i18n`. `lodash.snakeCase('common_country_i18n')`
 * mangles this to `common_country_i_18_n` — it tokenizes the digit/letter
 * boundary inside `i18n` as separate words, the exact same class of bug
 * `i18n-embedded.ts`'s `getI18nEmbeddedBaseName` already works around for
 * column names (see that module's doc comment). `indexesManager` must not
 * re-mangle an already-snake-case `tableName` that happens to end in the
 * companion-table suffix (add-i18n-table-codegen, design.md D1/D2): strip the
 * suffix before snake-casing the rest, then re-append it literally.
 */
const TABLE_NAME_I18N_SUFFIX = /_?i18n$/i;

export function indexesManager({
    indexProperties = [],
    isI18n = false,
    tableName,
}: IndexesManagerOptions): string {
    let props = indexProperties;

    if (isI18n) {
        props = props.filter((property) => property.isI18n === isI18n);
    }

    const hasI18nTableSuffix = TABLE_NAME_I18N_SUFFIX.test(tableName);
    const tableNameSnake = hasI18nTableSuffix
        ? `${toSnakeCase(tableName.replace(TABLE_NAME_I18N_SUFFIX, ''))}_i18n`
        : toSnakeCase(tableName);
    const usedNames = new Set<string>();

    const entries = props.map((indexProperty) => {
        const fields = indexProperty.indexFields ?? [indexProperty.name];
        const isUnique = indexProperty.index === 'unique';
        const builderFn = isUnique ? 'uniqueIndex' : 'index';

        const resolvedName = indexProperty.indexName
            ? toSnakeCase(indexProperty.indexName)
            : `${tableNameSnake}_${fields.map((f) => toSnakeCase(f)).join('_')}`;

        const name = shortenIdentifier(resolvedName);

        if (usedNames.has(name)) {
            throw new Error(
                `[codegen] Duplicate Drizzle index name '${name}' on table '${tableName}'. Possible causes: the same field set indexed twice (e.g. a unique and a plain index over the same fields), two properties declaring the same explicit 'indexName', or (astronomically unlikely) two distinct long names hashing to the same shortened value. Set distinct explicit 'indexName' values in the YAML to disambiguate.`,
            );
        }

        usedNames.add(name);

        const accessors = fields.map((f) => `table.${toCamelCase(f)}`).join(', ');

        if (indexProperty.indexUsing) {
            return `${builderFn}('${name}').using('${indexProperty.indexUsing}', ${accessors})`;
        }

        return `${builderFn}('${name}').on(${accessors})`;
    });

    return entries.join(',\n');
}

export interface VariablesInjectorManagerOptions {
    injections: VariableInjectionStatement[];
    nTabulations?: number;
    sortInjections?: boolean;
}

/** Generate Angular `inject()` calls for dependency injection. */
export function variablesInjectorManager({
    injections = [],
    nTabulations = 1,
    sortInjections = true,
}: VariablesInjectorManagerOptions): string {
    const tabulation = '    ';
    const deduped: VariableInjectionStatement[] = [];

    for (const injection of injections) {
        if (!deduped.some((d) => d.variableName === injection.variableName)) {
            deduped.push(injection);
        }
    }

    if (sortInjections) {
        deduped.sort((a, b) =>
            a.variableName.toLowerCase().localeCompare(b.variableName.toLowerCase()),
        );
    }

    let response = '';
    for (const [i, inj] of deduped.entries()) {
        response += `${tabulation.repeat(nTabulations)}const ${inj.variableName} = inject(${inj.className});`;
        if (i !== deduped.length - 1) response += '\n';
    }

    return response;
}
