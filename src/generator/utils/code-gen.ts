/**
 * Code-generation manager functions — TypeScript ports of the Handlebars helpers:
 * importManager, constructorInjectorManager, returnTypeManager, indexesManager, variablesInjectorManager.
 */

import type {
    ConstructorInjectionStatement,
    ImportStatement,
    Property,
    ReturnTypeStatement,
    VariableInjectionStatement,
} from '../domain/model.js';

import { toCamelCase, toSnakeCase } from './string-utils.js';

export interface ImportManagerOptions {
    commandType?: 'export' | 'import';
    imports: ImportStatement[];
    sortImportedClasses?: boolean;
    sortImports?: boolean;
}

/** Group imports by path, deduplicate items, sort, return formatted import/export string. */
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

export interface IndexesManagerOptions {
    indexProperties: Property[];
    isI18n?: boolean;
}

/**
 * Generate Drizzle `index()`/`uniqueIndex()` builder calls from `Property[]`
 * (successor of the Sequelize `@Table` `indexes:` array emission). Each entry
 * is a standalone expression meant to sit inside a `pgTable` third-argument
 * callback: `(table) => [ <entry>, <entry>, ... ]`.
 *
 * The index NAME is snake_case (a DB identifier, defaulting to
 * `<field(s)>_key` for unique / `<field(s)>_idx` for plain when `indexName`
 * is not specified); the `.on(table.<field>)` accessors stay camelCase — they
 * are JS property access into the pgTable object, not DB identifiers.
 */
export function indexesManager({
    indexProperties = [],
    isI18n = false,
}: IndexesManagerOptions): string {
    let props = indexProperties;

    if (isI18n) {
        props = props.filter((property) => property.isI18n === isI18n);
    }

    const entries = props.map((indexProperty) => {
        const fields = indexProperty.indexFields ?? [indexProperty.name];
        const isUnique = indexProperty.index === 'unique';
        const builderFn = isUnique ? 'uniqueIndex' : 'index';

        const name = indexProperty.indexName
            ? toSnakeCase(indexProperty.indexName)
            : `${fields.map((f) => toSnakeCase(f)).join('_')}_${isUnique ? 'key' : 'idx'}`;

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
