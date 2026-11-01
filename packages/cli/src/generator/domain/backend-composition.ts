/**
 * Pure generators of the backend composition files of an installed project: a function of the
 * manifests of the resolved package set, byte-identical for the same set. Output is formatted the
 * way the scaffold's Prettier (`printWidth` 100, organize-imports) prints it, so a render never
 * differs from a formatted tree. Developer registrations enter through `project.composition.ts`
 * (spread last); no generated file is edited by `catalyst generate` or by the installer.
 */

import { toCamelCase, toPascalCase } from '../utils/string-utils.js';
import {
  aggregateName,
  aggregateSchemaKey,
  type PackageManifest,
  type PackageManifestAggregate,
  type PackageManifestBridgeProvider,
  type PackageManifestRelation,
} from './package-manifest.js';

const PRINT_WIDTH = 100;
const INDENT = '  ';

export const BACKEND_COMPOSITION_PATHS = [
  'src/app.module.ts',
  'src/@bridges/bridges.module.ts',
  'src/@bridges/providers/index.ts',
  'src/@config/drizzle/aurora-drizzle-schema.ts',
  'src/@config/drizzle/aurora-field-schemas.ts',
  'src/@config/bullmq/index.ts',
] as const;

export type BackendCompositionPath = (typeof BACKEND_COMPOSITION_PATHS)[number];

/** Generated file content keyed by its path relative to `backend/`. */
export type BackendCompositionFiles = Record<BackendCompositionPath, string>;

const HEADER_WITH_DEVELOPER_COUNTERPART = `/**
 * @aurora-catalyst-generated
 * @source cliter/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
`;

const HEADER_BARREL = `/**
 * @aurora-catalyst-generated
 * @source cliter/packages
 *
 * Composed from the installed package manifests on every render; it has no developer counterpart.
 */
`;

const BRIDGES_DOC = `/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 *
 * Imports the supplier modules whose adapters live in their own @bridges/<bc>/<module>/adapters/
 * folders, and registers the bridge entries that bind port tokens to adapters through
 * \`useExisting\`. Exception (HR-BRIDGES-003, E3): an adapter whose supplier ships in a package
 * installable without its consumer lives in the consumer's @bridges/ and is provided here.
 *
 * Consumers inject ports via \`@Inject(<TOKEN>)\` without importing the supplier module; only the
 * tokens are exported (HR-BRIDGES-003).
 *
 * \`AuthenticationModule\` gives access to the exported \`AuthenticationCacheInvalidatorAdapter\`.
 *
 * See \`.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md\` for the full pattern.
 */
`;

const DRIZZLE_DOC = `/**
 * Cross-BC relations (HR-BRIDGES-003, E2), generated from the \`relations\` of the package manifests.
 * They live here and nowhere else: each \`<bc>.relations.ts\` resolves \`defineRelations\` over its own
 * schema, so a relation to another BC's table is inexpressible there, and RQB v2 resolves the
 * relations object once, at the call site that declares the merged schema. Every bounded context's
 * tables live in ONE Postgres database behind ONE Drizzle engine; a context split would have to
 * unwind every entry below.
 */
`;

const FIELD_SCHEMAS_DOC = `/**
 * Assembly point of \`aggregateName\` -> \`FieldSchema[]\`, forwarded through \`CoreModule.forRoot()\` to
 * the masked-property query guard. Every aggregate is registered, not only those declaring a
 * secret: the guard walks relation edges through the PARENT's schema, so an unregistered parent
 * leaves every masked child behind it queryable. Each key is the \`aggregateName\` of the generated
 * repository; imports go through each module's public \`domain\` barrel. It lives in @config/
 * because it imports from \`@app/**\` (HR-PORTS-001).
 */
`;

const APP_MODULE_CORE_COMMENT = `    // HR-PORTS-001: app.module.ts is the ONE composition root allowed to know about every BC's
    // schema/relations. It assembles them (via \`@config/drizzle\`, NOT \`@aurora/\`) and hands the
    // merged \`{ schema, relations }\` into CoreModule.forRoot(), so \`@aurora/\` stays
    // wholesale-replaceable with zero app-specific knowledge.
    CoreModule.forRoot({
      relations: auroraDrizzleRelations,
      schema: auroraDrizzleSchema,
      // Activates the masked-property query guard. EVERY aggregate is registered, not only the
      // ones declaring a secret: the guard follows relation edges through the PARENT's schema, so
      // an unregistered parent leaves every masked child behind it queryable.
      maskedPropertySchemas: auroraFieldSchemas,
    }),
`;

/**
 * Packages in `requires` order (a required package before the one that needs it), ties broken by
 * name. Requirements absent from the set are ignored: resolving them is the caller's job.
 */
export function orderPackageManifests(
  manifests: PackageManifest[],
): PackageManifest[] {
  const inSet = new Set(manifests.map((manifest) => manifest.name));
  const pending = [...manifests].sort((a, b) => a.name.localeCompare(b.name));
  const emitted = new Set<string>();
  const ordered: PackageManifest[] = [];

  while (pending.length > 0) {
    const nextIndex = pending.findIndex((manifest) =>
      manifest.requires.every(
        (required) => !inSet.has(required) || emitted.has(required),
      ),
    );

    if (nextIndex === -1) {
      throw new Error(
        `requires cycle among: ${pending.map((manifest) => manifest.name).join(', ')}`,
      );
    }

    const [next] = pending.splice(nextIndex, 1);

    emitted.add(next.name);
    ordered.push(next);
  }

  return ordered;
}

function compareIgnoringCase(a: string, b: string): number {
  const left = a.toUpperCase();
  const right = b.toUpperCase();

  if (left < right) return -1;

  return left > right ? 1 : 0;
}

function isRelative(specifier: string): boolean {
  return specifier.startsWith('.');
}

/** Import declarations ordered and wrapped as the organize-imports Prettier plugin leaves them. */
class ImportBlock {
  private readonly namesBySpecifier = new Map<string, Set<string>>();

  add(specifier: string, name: string): void {
    const names = this.namesBySpecifier.get(specifier) ?? new Set<string>();

    names.add(name);
    this.namesBySpecifier.set(specifier, names);
  }

  render(): string {
    const specifiers = [...this.namesBySpecifier.keys()].sort((a, b) => {
      if (isRelative(a) !== isRelative(b)) return isRelative(a) ? 1 : -1;

      return compareIgnoringCase(a, b);
    });

    return specifiers
      .map((specifier) => {
        const names = [...this.namesBySpecifier.get(specifier)!].sort(
          compareIgnoringCase,
        );
        const single = `import { ${names.join(', ')} } from '${specifier}';`;

        if (names.length === 1 || single.length <= PRINT_WIDTH)
          return `${single}\n`;

        const lines = names.map((name) => `${INDENT}${name},\n`).join('');

        return `import {\n${lines}} from '${specifier}';\n`;
      })
      .join('');
  }
}

/** `key: value,` that moves the value to its own line when the property does not fit. */
function property(indent: string, key: string, value: string): string {
  const line = `${indent}${key}: ${value},`;

  if (line.length <= PRINT_WIDTH) return `${line}\n`;

  return `${indent}${key}:\n${indent}${INDENT}${value},\n`;
}

/** `key: [a, b],` that expands one element per line when the array does not fit. */
function arrayProperty(indent: string, key: string, items: string[]): string {
  const line = `${indent}${key}: [${items.join(', ')}],`;

  if (line.length <= PRINT_WIDTH) return `${line}\n`;

  const elements = items.map((item) => `${indent}${INDENT}${item},\n`).join('');

  return `${indent}${key}: [\n${elements}${indent}],\n`;
}

/** `key: head(argument),` that breaks the call arguments when the property does not fit. */
function callProperty(
  indent: string,
  key: string,
  head: string,
  argument: string,
): string {
  const line = `${indent}${key}: ${head}(${argument}),`;

  if (line.length <= PRINT_WIDTH) return `${line}\n`;

  return `${indent}${key}: ${head}(\n${indent}${INDENT}${argument},\n${indent}),\n`;
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

function moduleClass(boundedContext: string): string {
  return `${toPascalCase(boundedContext)}Module`;
}

function moduleSpecifier(boundedContext: string): string {
  return `@api/${boundedContext}/${boundedContext}.module.js`;
}

function bridgeConstant(provider: PackageManifestBridgeProvider): string {
  return `${toCamelCase(provider.name)}Bridge`;
}

/** The generated `AppModule`: every declared module, then the project's, after the fixed core. */
export function generateAppModule(manifests: PackageManifest[]): string {
  const ordered = orderPackageManifests(manifests);
  const boundedContexts = unique(
    ordered.flatMap((manifest) => manifest.backend.modules),
  );
  const imports = new ImportBlock();

  imports.add('@aurora/core.module.js', 'CoreModule');
  imports.add('@aurora/modules/index.js', 'AuthenticationModule');
  imports.add('@aurora/modules/index.js', 'HandlerRegistryModule');
  imports.add('@aurora/modules/index.js', 'HealthModule');
  imports.add('@aurora/modules/manual/index.js', 'ManualModule');
  imports.add('@bridges/bridges.module.js', 'BridgesModule');

  for (const name of [
    'auroraDrizzleRelations',
    'auroraDrizzleSchema',
    'auroraFieldSchemas',
    'DrizzleMigrationsModule',
  ])
    imports.add('@config/drizzle/index.js', name);

  imports.add('@nestjs/common', 'Module');
  imports.add('./app.controller.js', 'AppController');
  imports.add('./app.service.js', 'AppService');
  imports.add('./project.composition.js', 'projectModules');

  for (const boundedContext of boundedContexts)
    imports.add(moduleSpecifier(boundedContext), moduleClass(boundedContext));

  const packageModules = boundedContexts
    .map((boundedContext) => `    ${moduleClass(boundedContext)},\n`)
    .join('');

  return `${HEADER_WITH_DEVELOPER_COUNTERPART}${imports.render()}
@Module({
  imports: [
${APP_MODULE_CORE_COMMENT}    DrizzleMigrationsModule,
    AuthenticationModule,
    BridgesModule,
    HandlerRegistryModule,
    HealthModule,
    ManualModule,
${packageModules}    ...projectModules,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
`;
}

/** The generated `BridgesModule`: supplier modules, adapters and bridge providers, tokens exported. */
export function generateBridgesModule(manifests: PackageManifest[]): string {
  const ordered = orderPackageManifests(manifests);
  const boundedContexts = unique(
    ordered.flatMap((manifest) => manifest.backend.bridges.imports),
  );
  const providers = ordered.flatMap(
    (manifest) => manifest.backend.bridges.providers,
  );
  const imports = new ImportBlock();

  imports.add('@aurora/modules/index.js', 'AuthenticationModule');
  imports.add('@nestjs/common', 'Global');
  imports.add('@nestjs/common', 'Module');
  imports.add('../project.composition.js', 'projectBridges');

  for (const boundedContext of boundedContexts)
    imports.add(moduleSpecifier(boundedContext), moduleClass(boundedContext));

  const moduleProviders: string[] = [];
  const exportedTokens: string[] = [];

  for (const provider of providers) {
    if (provider.adapter) {
      imports.add(provider.adapter.from, provider.adapter.name);
      moduleProviders.push(provider.adapter.name);
    }

    imports.add('@bridges/providers/index.js', bridgeConstant(provider));
    imports.add(provider.token.from, provider.token.name);
    moduleProviders.push(bridgeConstant(provider));
    exportedTokens.push(provider.token.name);
  }

  const moduleImports = [
    'AuthenticationModule',
    ...boundedContexts.map((boundedContext) => moduleClass(boundedContext)),
    '...projectBridges.imports',
  ];

  return `${HEADER_WITH_DEVELOPER_COUNTERPART}${imports.render()}
${BRIDGES_DOC}@Global()
@Module({
${arrayProperty(INDENT, 'imports', moduleImports)}${arrayProperty(INDENT, 'providers', [
    ...unique(moduleProviders),
    '...projectBridges.providers',
  ])}${arrayProperty(INDENT, 'exports', [...exportedTokens, '...projectBridges.exports'])}})
export class BridgesModule {}
`;
}

function barrel(exportedStems: string[]): string {
  if (exportedStems.length === 0) return `${HEADER_BARREL}export {};\n`;

  return `${HEADER_BARREL}${exportedStems
    .map((stem) => `export * from './${stem}.js';\n`)
    .join('')}`;
}

/** `@bridges/providers/index.ts`: one `export *` per bridge provider file. */
export function generateBridgeProvidersBarrel(
  manifests: PackageManifest[],
): string {
  return barrel(
    orderPackageManifests(manifests).flatMap((manifest) =>
      manifest.backend.bridges.providers.map(
        (provider) => `${provider.name}.bridge`,
      ),
    ),
  );
}

/** `@config/bullmq/index.ts`: one `export *` per declared queue file. */
export function generateQueueBarrel(manifests: PackageManifest[]): string {
  return barrel(
    orderPackageManifests(manifests).flatMap(
      (manifest) => manifest.backend.queues,
    ),
  );
}

function relationExpression(
  indent: string,
  label: string,
  ownerKey: string,
  relation: PackageManifestRelation,
): string {
  const inner = `${indent}${INDENT}`;

  if ('one' in relation) {
    return `${indent}${label}: r.one.${relation.one}({\n${property(inner, 'from', `r.${ownerKey}.${relation.from}`)}${property(inner, 'to', `r.${relation.one}.${relation.to}`)}${indent}}),\n`;
  }

  const { through } = relation;

  if (!through) {
    return `${indent}${label}: r.many.${relation.many}({\n${property(inner, 'from', `r.${ownerKey}.${relation.from}`)}${property(inner, 'to', `r.${relation.many}.${relation.to}`)}${indent}}),\n`;
  }

  const from = callProperty(
    inner,
    'from',
    `r.${ownerKey}.${relation.from}.through`,
    `r.${through.table}.${through.from}`,
  );
  const to = callProperty(
    inner,
    'to',
    `r.${relation.many}.${relation.to}.through`,
    `r.${through.table}.${through.to}`,
  );

  return `${indent}${label}: r.many.${relation.many}({\n${from}${to}${indent}}),\n`;
}

/** `aurora-drizzle-schema.ts`: per-BC schema and relations spreads plus the cross-BC relations (E2). */
export function generateDrizzleSchema(manifests: PackageManifest[]): string {
  const ordered = orderPackageManifests(manifests);
  const imports = new ImportBlock();
  const boundedContexts = unique(
    ordered.flatMap((manifest) => Object.keys(manifest.backend.aggregates)),
  );
  const ownerBoundedContextByKey = new Map<string, string>();

  for (const manifest of ordered) {
    for (const [boundedContext, modules] of Object.entries(
      manifest.backend.aggregates,
    )) {
      for (const { name } of modules) {
        ownerBoundedContextByKey.set(
          aggregateSchemaKey(boundedContext, name),
          boundedContext,
        );
      }
    }
  }

  imports.add('drizzle-orm', 'defineRelationsPart');
  imports.add('../../project.composition.js', 'projectDrizzleRelations');
  imports.add('../../project.composition.js', 'projectDrizzleSchema');

  for (const boundedContext of boundedContexts) {
    const camel = toCamelCase(boundedContext);

    imports.add(`@app/${boundedContext}/${boundedContext}.relations.js`, `${camel}Relations`);
    imports.add(`@app/${boundedContext}/${boundedContext}.relations.js`, `${camel}Schema`);
  }

  const schemaSpreads = [
    ...boundedContexts.map(
      (boundedContext) => `${INDENT}...${toCamelCase(boundedContext)}Schema,\n`,
    ),
    `${INDENT}...projectDrizzleSchema,\n`,
  ].join('');

  const relationEntries = ordered.flatMap((manifest) =>
    Object.entries(manifest.backend.relations),
  );
  const crossBcBody = relationEntries
    .map(([ownerKey, labels]) => {
      const entries = Object.entries(labels)
        .map(([label, relation]) =>
          relationExpression(`${INDENT}${INDENT}`, label, ownerKey, relation),
        )
        .join('');

      return `${INDENT}${ownerKey}: {\n${entries}${INDENT}},\n`;
    })
    .join('');
  const crossBcRelations =
    relationEntries.length === 0
      ? 'defineRelationsPart(auroraDrizzleSchema, (r) => ({}));'
      : `defineRelationsPart(auroraDrizzleSchema, (r) => ({\n${crossBcBody}}));`;

  const relationSpreads = boundedContexts
    .map((boundedContext) => `${INDENT}...${toCamelCase(boundedContext)}Relations,\n`)
    .join('');
  const overrides = relationEntries
    .map(([ownerKey]) => {
      const bcRelations = `${toCamelCase(ownerBoundedContextByKey.get(ownerKey)!)}Relations`;

      return `${INDENT}${ownerKey}: {
${INDENT}${INDENT}...${bcRelations}.${ownerKey},
${INDENT}${INDENT}relations: {
${INDENT}${INDENT}${INDENT}...${bcRelations}.${ownerKey}.relations,
${INDENT}${INDENT}${INDENT}...crossBcRelations.${ownerKey}.relations,
${INDENT}${INDENT}},
${INDENT}},
`;
    })
    .join('');

  return `${HEADER_WITH_DEVELOPER_COUNTERPART}${imports.render()}
export const auroraDrizzleSchema = {
${schemaSpreads}};

${DRIZZLE_DOC}const crossBcRelations = ${crossBcRelations}

export const auroraDrizzleRelations = {
${relationSpreads}${overrides}${INDENT}...projectDrizzleRelations,
};
`;
}

function fieldSchemaEntries(
  boundedContext: string,
  aggregate: PackageManifestAggregate,
): { key: string; symbol: string }[] {
  const key = aggregateName(boundedContext, aggregate.name);
  const entries = [{ key, symbol: `${key}FieldSchema` }];

  if (aggregate.customFields) {
    entries.push({
      key: `${key}CustomFieldValue`,
      symbol: `${key}CustomFieldValueFieldSchema`,
    });
  }

  return entries;
}

/** `aurora-field-schemas.ts`: every declared aggregate, so the masked-property guard walks it all. */
export function generateFieldSchemas(manifests: PackageManifest[]): string {
  const imports = new ImportBlock();
  let registry = '';

  imports.add('@aurorajs.dev/core-back', 'FieldSchema');
  imports.add('../../project.composition.js', 'projectFieldSchemas');

  for (const manifest of orderPackageManifests(manifests)) {
    for (const [boundedContext, aggregates] of Object.entries(
      manifest.backend.aggregates,
    )) {
      for (const aggregate of aggregates) {
        const specifier = `@app/${boundedContext}/${aggregate.name}/domain/index.js`;

        for (const { key, symbol } of fieldSchemaEntries(boundedContext, aggregate)) {
          imports.add(specifier, symbol);
          registry += property(INDENT, key, symbol);
        }
      }
    }
  }

  return `${HEADER_WITH_DEVELOPER_COUNTERPART}${imports.render()}
${FIELD_SCHEMAS_DOC}export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
${registry}${INDENT}...projectFieldSchemas,
};
`;
}

/** Every backend composition file for the package set, keyed by its path relative to `backend/`. */
export function generateBackendComposition(
  manifests: PackageManifest[],
): BackendCompositionFiles {
  return {
    'src/@bridges/bridges.module.ts': generateBridgesModule(manifests),
    'src/@bridges/providers/index.ts': generateBridgeProvidersBarrel(manifests),
    'src/@config/bullmq/index.ts': generateQueueBarrel(manifests),
    'src/@config/drizzle/aurora-drizzle-schema.ts': generateDrizzleSchema(manifests),
    'src/@config/drizzle/aurora-field-schemas.ts': generateFieldSchemas(manifests),
    'src/app.module.ts': generateAppModule(manifests),
  };
}
