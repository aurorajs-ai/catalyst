/**
 * Pure generators of the backend composition files of an installed project: a function of the
 * manifests of the resolved package set, byte-identical for the same set. Output is formatted the
 * way the scaffold's Prettier (`printWidth` 100, organize-imports) prints it, so a render never
 * differs from a formatted tree. Developer registrations enter through `project.composition.ts`
 * (spread last); no generated file is edited by `catalyst generate` or by `catalyst add`.
 */

import { toCamelCase, toPascalCase } from '../utils/string-utils.ts';
import { BLUEPRINT_FOLDER } from './config.ts';
import {
  arrayProperty,
  callProperty,
  HEADER_WITH_DEVELOPER_COUNTERPART,
  ImportBlock,
  INDENT,
  property,
  unique,
} from './composition-format.ts';
import {
  getCustomFieldValueAggregateName,
  getCustomFieldValueFieldSchemaSymbol,
} from './custom-field-value.ts';
import {
  aggregateName,
  aggregateSchemaKey,
  type PackageManifest,
  type PackageManifestAggregate,
  type PackageManifestBridgeProvider,
  type PackageManifestRelation,
} from './package-manifest.ts';

export const BACKEND_COMPOSITION_PATHS = [
  'src/app.module.ts',
  'src/@bridges/bridges.module.ts',
  'src/@bridges/providers/index.ts',
  'src/@config/drizzle/aurora-drizzle-schema.ts',
  'src/@config/drizzle/aurora-field-schemas.ts',
  'src/@config/bullmq/index.ts',
  'src/@config/authentication/authentication.composition.ts',
] as const;

export type BackendCompositionPath = (typeof BACKEND_COMPOSITION_PATHS)[number];

/** Generated file content keyed by its path relative to `backend/`. */
export type BackendCompositionFiles = Record<BackendCompositionPath, string>;

const HEADER_BARREL = `/**
 * @aurora-catalyst-generated
 * @source ${BLUEPRINT_FOLDER}/packages
 *
 * Composed from the installed package manifests on every render; it has no developer counterpart.
 */
`;

const BRIDGES_DOC = `/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 *
 * Imports the supplier modules whose adapters live in their own @bridges/<bc>/<module>/adapters/
 * folders, and registers the bridge entries that bind port tokens to adapters through
 * \`useExisting\`. Exception (HR-BRIDGES-004, E3): an adapter whose supplier ships in a package
 * installable without its consumer lives in the consumer's @bridges/ and is provided here.
 *
 * Consumers inject ports via \`@Inject(<TOKEN>)\` without importing the supplier module; only the
 * tokens are exported (HR-BRIDGES-004).
 *
 * \`AuthenticationModule\` gives access to the exported \`AuthenticationCacheInvalidatorAdapter\`.
 *
 * See \`.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md\` for the full pattern.
 */
`;

const DRIZZLE_DOC = `/**
 * Cross-BC relations of the package-owned bounded contexts (HR-BRIDGES-004, E2), generated from the
 * \`relations\` of the package manifests. The relations of a project-owned bounded context live in
 * \`projectCrossBcRelations\` of \`project.composition.ts\`, which \`catalyst generate\` maintains.
 * Neither goes in a \`<bc>.relations.ts\`: it resolves \`defineRelations\` over its own schema, so a
 * relation to another BC's table is inexpressible there, and RQB v2 resolves the relations object
 * once, at the call site that declares the merged schema. Every bounded context's tables live in ONE
 * Postgres database behind ONE Drizzle engine; a context split would have to unwind every entry.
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
    const parent = { aggregateName: key };

    entries.push({
      key: getCustomFieldValueAggregateName(parent),
      symbol: getCustomFieldValueFieldSchemaSymbol(parent),
    });
  }

  return entries;
}

/** Breaks a one-line array declaration across lines past 100 columns, as the scaffold's Prettier prints it. */
function arrayDeclaration(prefix: string, elements: string[]): string {
  const inline = `${prefix}[${elements.join(', ')}];`;

  if (inline.length <= 100) return inline;

  return `${prefix}[\n${elements.map((element) => `${INDENT}${element},\n`).join('')}];`;
}

/**
 * `auroraMcpModules`: the package entries first, minus any the project also registers in
 * `projectMcpModules` (a package module flagged `hasMcp` in the project's copy of its YAML), so an id
 * is listed once. Without package entries it is just the project's.
 */
function mcpModulesDeclaration(symbols: string[]): string {
  if (symbols.length === 0) return arrayDeclaration('export const auroraMcpModules = ', ['...projectMcpModules']);

  return `${arrayDeclaration('const packageMcpModules = ', symbols)}

export const auroraMcpModules = [
${INDENT}...packageMcpModules.filter((entry) => !projectMcpModules.some((own) => own.id === entry.id)),
${INDENT}...projectMcpModules,
];`;
}

/**
 * `aurora-field-schemas.ts`: every declared aggregate, so the masked-property guard walks it all.
 * `mcpModules` holds the `<bc>/<module>` keys of the package modules declaring `hasMcp: true`, resolved
 * by the caller from the module YAMLs (this function stays pure); their MCP entries precede the project's.
 */
export function generateFieldSchemas(
  manifests: PackageManifest[],
  mcpModules: ReadonlySet<string> = new Set(),
): string {
  const imports = new ImportBlock();
  const mcpSymbols: string[] = [];
  let registry = '';

  imports.add('@aurorajs.dev/core-back', 'FieldSchema');
  imports.add('../../project.composition.js', 'projectFieldSchemas');
  imports.add('../../project.composition.js', 'projectMcpModules');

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

        if (mcpModules.has(`${boundedContext}/${aggregate.name}`)) {
          const symbol = `${aggregateName(boundedContext, aggregate.name)}McpModule`;

          imports.add(specifier, symbol);
          mcpSymbols.push(symbol);
        }
      }
    }
  }

  return `${HEADER_WITH_DEVELOPER_COUNTERPART}${imports.render()}
${FIELD_SCHEMAS_DOC}export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
${registry}${INDENT}...projectFieldSchemas,
};

${MCP_MODULES_DOC}${mcpModulesDeclaration(mcpSymbols)}
`;
}

const MCP_MODULES_DOC = `/**
 * Assembly point of the MCP module entries (\`hasMcp: true\`) the MCP server lists: the entries of your
 * own modules, registered by \`catalyst generate\` in \`projectMcpModules\` of \`project.composition.ts\`.
 */
`;

/** The package whose presence turns the authentication guards on and removes the local defaults. */
const IDENTITY_PACKAGE = 'identity';

const AUTHENTICATION_GUARDS_DOC = {
  disabled: `/**
 * Guards behind \`@Auth\`: \`identity\` is not installed, so both guards are the disabled ones and
 * every endpoint is open. Read by \`@aurora/decorators/auth.decorator.ts\`.
 */
`,
  identity: `/**
 * Guards behind \`@Auth\`: \`identity\` is installed, so the JWT and permissions guards protect every
 * endpoint. Read by \`@aurora/decorators/auth.decorator.ts\`.
 */
`,
};

const AUTHENTICATION_PROVIDERS_DOC = {
  disabled: `/**
 * Local defaults of \`AuthenticationModule\`: an anonymous account loader, a null access-token
 * state reader that fails closed (the scaffold has no access-token table) and a null browser-session
 * resolver, so no cookie authenticates. Spread by \`authentication.module.ts\`, which stays a leaf
 * (HR-MODGRAPH-001).
 */
`,
  identity: `/**
 * Local defaults of \`AuthenticationModule\`: none. \`identity\` binds the real \`ACCOUNT_LOADER\`,
 * \`ACCESS_TOKEN_STATE_READER\` and \`BROWSER_SESSION_RESOLVER\` through \`BridgesModule\`, and a
 * provider declared inside the module would shadow the global one. Spread by
 * \`authentication.module.ts\`, which stays a leaf (HR-MODGRAPH-001).
 */
`,
};

/**
 * The authentication composition point, selected by whether `identity` is installed. The imports go
 * to the leaf files, never to the `authentication` barrel: that barrel re-exports
 * `authentication.module.ts`, which spreads this file's providers at decoration time, so reaching
 * it from here would close an import cycle.
 */
export function authenticationComposition(withIdentity: boolean): string {
  const imports = new ImportBlock();
  const variant = withIdentity ? 'identity' : 'disabled';

  imports.add('@nestjs/common', 'Provider');

  let guards: string;
  let providers: string;

  if (withIdentity) {
    const guardsBarrel = '@aurora/modules/authentication/infrastructure/guards/index.js';

    imports.add(guardsBarrel, 'AuthenticationJwtGuard');
    imports.add(guardsBarrel, 'AuthorizationPermissionsGuard');
    guards = 'export const authenticationGuards = [AuthenticationJwtGuard, AuthorizationPermissionsGuard];\n';
    providers = 'export const authenticationLocalProviders: Provider[] = [];\n';
  } else {
    const authentication = '@aurora/modules/authentication';
    const localProvider = `${authentication}/infrastructure/strategies/local-provider`;

    imports.add(`${authentication}/domain/ports/index.js`, 'ACCESS_TOKEN_STATE_READER');
    imports.add(`${authentication}/domain/ports/index.js`, 'ACCOUNT_LOADER');
    imports.add(`${authentication}/domain/ports/index.js`, 'BROWSER_SESSION_RESOLVER');
    imports.add(`${localProvider}/anonymous-account-loader.adapter.js`, 'AnonymousAccountLoaderAdapter');
    imports.add(
      `${localProvider}/null-access-token-state-reader.adapter.js`,
      'NullAccessTokenStateReaderAdapter',
    );
    imports.add(
      `${localProvider}/null-browser-session-resolver.adapter.js`,
      'NullBrowserSessionResolverAdapter',
    );
    imports.add('@aurorajs.dev/core-back', 'AuthenticationDisabledAdapterGuard');
    imports.add('@aurorajs.dev/core-back', 'AuthorizationDisabledAdapterGuard');
    guards = `export const authenticationGuards = [
${INDENT}AuthenticationDisabledAdapterGuard,
${INDENT}AuthorizationDisabledAdapterGuard,
];
`;
    providers = `export const authenticationLocalProviders: Provider[] = [
${INDENT}AnonymousAccountLoaderAdapter,
${INDENT}{ provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter },
${INDENT}NullAccessTokenStateReaderAdapter,
${INDENT}{ provide: ACCESS_TOKEN_STATE_READER, useExisting: NullAccessTokenStateReaderAdapter },
${INDENT}NullBrowserSessionResolverAdapter,
${INDENT}{ provide: BROWSER_SESSION_RESOLVER, useExisting: NullBrowserSessionResolverAdapter },
];
`;
  }

  return `${HEADER_BARREL}${imports.render()}
${AUTHENTICATION_GUARDS_DOC[variant]}${guards}
${AUTHENTICATION_PROVIDERS_DOC[variant]}${providers}`;
}

/** `@config/authentication/authentication.composition.ts`: guards and local defaults for the set. */
export function generateAuthenticationComposition(manifests: PackageManifest[]): string {
  return authenticationComposition(
    manifests.some((manifest) => manifest.name === IDENTITY_PACKAGE),
  );
}

/** Every backend composition file for the package set, keyed by its path relative to `backend/`. */
export function generateBackendComposition(
  manifests: PackageManifest[],
  mcpModules: ReadonlySet<string> = new Set(),
): BackendCompositionFiles {
  return {
    'src/@bridges/bridges.module.ts': generateBridgesModule(manifests),
    'src/@bridges/providers/index.ts': generateBridgeProvidersBarrel(manifests),
    'src/@config/authentication/authentication.composition.ts':
      generateAuthenticationComposition(manifests),
    'src/@config/bullmq/index.ts': generateQueueBarrel(manifests),
    'src/@config/drizzle/aurora-drizzle-schema.ts': generateDrizzleSchema(manifests),
    'src/@config/drizzle/aurora-field-schemas.ts': generateFieldSchemas(manifests, mcpModules),
    'src/app.module.ts': generateAppModule(manifests),
  };
}
