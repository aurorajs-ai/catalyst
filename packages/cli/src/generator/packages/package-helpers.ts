/** Shared helpers used by multiple package install scripts. */
import * as fs from 'node:fs';
import { dirname, join } from 'node:path';
import { Node, type SourceFile } from 'ts-morph';

import type { PackageInstallerContext } from './package-installer.js';

import { ArrayDriver } from '../engine/code-writer/drivers/array.driver.js';
import { CallExpressionDriver } from '../engine/code-writer/drivers/call-expression.driver.js';
import { DecoratorDriver } from '../engine/code-writer/drivers/decorator.driver.js';
import { ImportDriver } from '../engine/code-writer/drivers/import.driver.js';
import { getInitializer } from '../engine/code-writer/helpers.js';

/** Declare a package module in `app.module.ts`: adds the import and registers it in `@Module({ imports })`. */
export function declareBackPackageModule(
  ctx: PackageInstallerContext,
  moduleName: string,
  importPath: string,
): void {
  const appModule = ctx.sourceFile('app.module.ts');

  ImportDriver.createImportItems(appModule, importPath, [moduleName]);
  DecoratorDriver.addModuleDecoratorProperty(
    appModule,
    'AppModule',
    'Module',
    'imports',
    moduleName,
  );

  appModule.saveSync();
}

/** Add `ScheduleModule.forRoot()` to `app.module.ts` imports if not already present. */
export function addScheduleModule(ctx: PackageInstallerContext): void {
  const appModule = ctx.sourceFile('app.module.ts');

  ImportDriver.createImportItems(appModule, '@nestjs/schedule', [
    'ScheduleModule',
  ]);
  DecoratorDriver.addModuleDecoratorProperty(
    appModule,
    'AppModule',
    'Module',
    'imports',
    'ScheduleModule.forRoot()',
  );

  appModule.saveSync();
}

/** Regenerate GraphQL type definitions via `npx ts-node generate-typings`. */
export async function runGraphqlTypes(
  ctx: PackageInstallerContext,
): Promise<void> {
  await ctx.exec('npx', ['ts-node', 'generate-typings']);
}

/**
 * Run the consumer's own Prettier over a list of workspace-relative file paths.
 *
 * Using the consumer's Prettier binary (via `npx prettier --write`) ensures
 * that the consumer's `.prettierrc`, `prettier-plugin-organize-imports`, and
 * trailing-comma settings are honoured. ts-morph emits files with
 * `useTrailingCommas: false` which typically violates `eslint-plugin-prettier/
 * recommended` on the consumer side — a single format pass after `saveSync()`
 * closes the gap without us having to replicate the consumer's Prettier config.
 */
export async function formatWorkspaceFiles(
  ctx: PackageInstallerContext,
  relativePaths: string[],
): Promise<void> {
  // Formatting is cosmetic: a failure must not abort an otherwise-correct install.
  // Log a warning and continue so the user can run prettier manually afterwards.
  try {
    await ctx.exec('npx', ['prettier', '--write', ...relativePaths]);
  } catch {
    console.warn(
      '[aurora-catalyst] prettier --write failed; files are correct but may not match your formatting config. Run `npx prettier --write` manually.',
    );
  }
}

/** Add an import and an element to a decorator-array property in `shared.module.ts`. */
export function addToSharedModule(
  sourceFile: SourceFile,
  propertyName: string,
  itemText: string,
  importPath?: string,
  importNames?: string[],
): void {
  if (importPath && importNames) {
    ImportDriver.createImportItems(sourceFile, importPath, importNames);
  }

  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'SharedModule',
    'Module',
    propertyName,
    itemText,
  );
}

/** Change the `useClass` of a provider inside a decorator-array property. */
export function changeSharedModuleAdapter(
  sourceFile: SourceFile,
  propertyName: string,
  provide: string,
  adapter: string,
  importPath: string,
  importNames: string[],
): void {
  ImportDriver.createImportItems(sourceFile, importPath, importNames);
  DecoratorDriver.changeModuleDecoratorPropertyAdapter(
    sourceFile,
    'SharedModule',
    'Module',
    propertyName,
    provide,
    adapter,
  );
}

/** Add a `{ provide, useClass }` provider to a decorator array, registering imports first. */
export function addProviderToModule(
  sourceFile: SourceFile,
  moduleName: string,
  decoratorName: string,
  propertyName: string,
  provide: string,
  useClass: string,
  importPath: string,
  importNames: string[],
): void {
  ImportDriver.createImportItems(sourceFile, importPath, importNames);

  const args = DecoratorDriver.getClassDecoratorArguments(
    sourceFile,
    moduleName,
    decoratorName,
  );
  const prop = args.getProperty(propertyName) as import('ts-morph').PropertyAssignment | undefined;

  if (!prop) return;

  const array = getInitializer(prop) as import('ts-morph').ArrayLiteralExpression | undefined;
  if (!array) return;

  const text = `\n{\n  provide : ${provide},\n  useClass: ${useClass},\n}`;
  ArrayDriver.addArrayItem(sourceFile, text, array);
}

/**
 * Idempotently wire the identity members (`iam`, `o-auth`) into `@bridges/bridges.module.ts`.
 * The `tools` entries `o-auth` depends on are added by `wireToolsBackend`.
 *
 * Adds the required imports and populates the three `@Module` arrays
 * (`imports`, `providers`, `exports`) without duplicating existing entries.
 * Preserves the `@Global()` decorator that the scaffold already ships.
 *
 * Design D3: idempotency is enforced by `DecoratorDriver.addModuleDecoratorProperty`
 * (skip-if-present by `element.getText()` compare) and by `ImportDriver.createImportItems`
 * (additive, deduped by named-import tracking).
 */
export function wireBridgesModule(sourceFile: SourceFile): void {
  // ── imports ─────────────────────────────────────────────────────────────────
  ImportDriver.createImportItems(sourceFile, '@api/iam/iam.module.js', [
    'IamModule',
  ]);
  ImportDriver.createImportItems(sourceFile, '@api/o-auth/o-auth.module.js', [
    'OAuthModule',
  ]);
  ImportDriver.createImportItems(sourceFile, '@aurora/modules/index.js', [
    'ACCESS_TOKEN_STATE_READER',
    'ACCOUNT_CACHE_INVALIDATOR',
    'ACCOUNT_LOADER',
    'CREDENTIAL_VERIFIER',
  ]);
  // The `iam` package ships no root `@bridges/iam/index.js`; the token lives in the `client` barrel.
  ImportDriver.createImportItems(sourceFile, '@bridges/iam/client/index.js', [
    'IAM_CLIENT_READER',
  ]);
  ImportDriver.createImportItems(sourceFile, '@bridges/iam/account-session/index.js', [
    'IAM_ACCOUNT_SESSION_REVOKER',
  ]);
  ImportDriver.createImportItems(sourceFile, '@bridges/o-auth/second-factor/index.js', [
    'OAUTH_SECOND_FACTOR',
  ]);
  ImportDriver.createImportItems(sourceFile, '@bridges/providers/index.js', [
    'accessTokenStateReaderBridge',
    'accountCacheInvalidatorBridge',
    'accountLoaderBridge',
    'credentialVerifierBridge',
    'iamAccountSessionRevokerBridge',
    'iamClientReaderBridge',
    'oAuthSecondFactorBridge',
  ]);

  // ── @Module.imports ──────────────────────────────────────────────────────────
  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'BridgesModule',
    'Module',
    'imports',
    'OAuthModule',
  );
  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'BridgesModule',
    'Module',
    'imports',
    'IamModule',
  );

  // ── @Module.providers ────────────────────────────────────────────────────────
  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'BridgesModule',
    'Module',
    'providers',
    'iamClientReaderBridge',
  );
  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'BridgesModule',
    'Module',
    'providers',
    'credentialVerifierBridge',
  );
  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'BridgesModule',
    'Module',
    'providers',
    'accountLoaderBridge',
  );
  for (const bridge of [
    'accountCacheInvalidatorBridge',
    'iamAccountSessionRevokerBridge',
    'accessTokenStateReaderBridge',
    'oAuthSecondFactorBridge',
  ]) {
    DecoratorDriver.addModuleDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'providers', bridge);
  }

  // ── @Module.exports ──────────────────────────────────────────────────────────
  // HR-BRIDGES-002: export ONLY Symbol tokens — never adapter classes.
  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'BridgesModule',
    'Module',
    'exports',
    'IAM_CLIENT_READER',
  );
  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'BridgesModule',
    'Module',
    'exports',
    'CREDENTIAL_VERIFIER',
  );
  DecoratorDriver.addModuleDecoratorProperty(
    sourceFile,
    'BridgesModule',
    'Module',
    'exports',
    'ACCOUNT_LOADER',
  );
  for (const token of [
    'ACCOUNT_CACHE_INVALIDATOR',
    'IAM_ACCOUNT_SESSION_REVOKER',
    'ACCESS_TOKEN_STATE_READER',
    'OAUTH_SECOND_FACTOR',
  ]) {
    DecoratorDriver.addModuleDecoratorProperty(sourceFile, 'BridgesModule', 'Module', 'exports', token);
  }

  sourceFile.saveSync();
}

/** One cross-BC adapter, its bridge provider and its port token, as `wireBridgeEntry` registers them. */
export interface BridgeEntry {
  /**
   * Absent when the supplier module registers and exports the adapter itself (canonical pattern:
   * `AutomationModule`, `StorageAccountModule`, `IamModule`); present for an E3 adapter that lives
   * in the consumer's `@bridges/`.
   */
  adapter?: { importPath: string; name: string };
  /** The `Provider` const exported by the `@bridges/providers/index.js` barrel. */
  bridge: string;
  /** The supplier module the entry needs in `BridgesModule.imports`, added once. */
  supplierModule?: { importPath: string; name: string };
  token: { importPath: string; name: string };
}

/**
 * Idempotently register ONE bridge entry in `@bridges/bridges.module.ts`: the adapter class and its
 * bridge as `providers`, the port token as the only `exports` element (HR-BRIDGES-003: tokens, never
 * adapters). The adapter is a provider of `BridgesModule` itself when its supplier ships in a package
 * the consumer is not part of (E3); without `adapter` the supplier module provides it. A
 * `supplierModule` is added to `imports` once; otherwise the module that supplies the injected
 * service must already be there (`wireBridgesModule` adds `IamModule` for the identity package).
 */
export function wireBridgeEntry(sourceFile: SourceFile, entry: BridgeEntry): void {
  const addToModule = (property: 'exports' | 'imports' | 'providers', element: string) =>
    DecoratorDriver.addModuleDecoratorProperty(sourceFile, 'BridgesModule', 'Module', property, element);

  if (entry.supplierModule) {
    ImportDriver.createImportItems(sourceFile, entry.supplierModule.importPath, [entry.supplierModule.name]);
    addToModule('imports', entry.supplierModule.name);
  }

  if (entry.adapter) {
    ImportDriver.createImportItems(sourceFile, entry.adapter.importPath, [entry.adapter.name]);
    addToModule('providers', entry.adapter.name);
  }

  ImportDriver.createImportItems(sourceFile, entry.token.importPath, [entry.token.name]);
  ImportDriver.createImportItems(sourceFile, '@bridges/providers/index.js', [entry.bridge]);

  addToModule('providers', entry.bridge);
  addToModule('exports', entry.token.name);

  sourceFile.saveSync();
}

/** The identity bounded contexts and their aggregates, as `registerModuleInFieldSchemaRegistry` takes them. */
const IDENTITY_AGGREGATES = [
  ['iam', 'IamAccount', 'account'],
  ['iam', 'IamBoundedContext', 'bounded-context'],
  ['iam', 'IamPermission', 'permission'],
  ['iam', 'IamPermissionRole', 'permission-role'],
  ['iam', 'IamRole', 'role'],
  ['iam', 'IamRoleAccount', 'role-account'],
  ['iam', 'IamTag', 'tag'],
  ['iam', 'IamTenant', 'tenant'],
  ['iam', 'IamTenantAccount', 'tenant-account'],
  ['iam', 'IamUser', 'user'],
  ['o-auth', 'OAuthAccessToken', 'access-token'],
  ['o-auth', 'OAuthApplication', 'application'],
  ['o-auth', 'OAuthApplicationClient', 'application-client'],
  ['o-auth', 'OAuthAuthorizationCode', 'authorization-code'],
  ['o-auth', 'OAuthClient', 'client'],
  ['o-auth', 'OAuthCredential', 'credential'],
  ['o-auth', 'OAuthRefreshToken', 'refresh-token'],
  ['o-auth', 'OAuthScope', 'scope'],
  ['o-auth', 'OAuthSession', 'session'],
] as const;

/**
 * Register `iam` and `o-auth` in both Drizzle aggregators. The first lets their repositories query;
 * the second feeds the masked-property query guard, which does not walk an unregistered aggregate
 * (a masked property reachable by relation from it becomes queryable again, BR-IAM-USER-016).
 * The packages ship no `*.aurora.yaml`, so the aggregates are declared here.
 */
export async function wireIdentityDrizzle(ctx: PackageInstallerContext): Promise<void> {
  for (const boundedContextName of ['iam', 'o-auth']) {
    // eslint-disable-next-line no-await-in-loop
    await ctx.codeWriterFor(boundedContextName).registerBcInDrizzleAggregation(boundedContextName);
  }

  for (const [boundedContextName, aggregateName, moduleName] of IDENTITY_AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await ctx.codeWriterFor(boundedContextName).registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName,
      hasCustomFields: false,
      moduleName,
    });
  }

  // A fresh writer re-reads the file the loop above just saved; `ctx.sourceFile` would hand back
  // the snapshot preloaded at context creation and overwrite those spreads.
  await ctx.codeWriterFor('iam').upsertCrossBcRelationEntries([...IDENTITY_CROSS_BC_RELATIONS]);
}

/**
 * The relations that cross the `iam` / `o-auth` boundary. Each per-BC `defineRelations` sees only its own
 * tables, so these live in `crossBcRelations`; without them Drizzle crashes eager-loading
 * `iamAccount.client` (account edit) on an undeclared relation.
 */
const IDENTITY_CROSS_BC_RELATIONS = [
  {
    ownerBoundedContextCamelCase: 'iam',
    ownerKey: 'iamAccount',
    relation: {
      expression: 'r.one.oAuthClient({ from: r.iamAccount.clientId, to: r.oAuthClient.id })',
      label: 'client',
    },
  },
  {
    ownerBoundedContextCamelCase: 'oAuth',
    ownerKey: 'oAuthCredential',
    relation: {
      expression: 'r.one.iamAccount({ from: r.oAuthCredential.accountId, to: r.iamAccount.id })',
      label: 'account',
    },
  },
  {
    ownerBoundedContextCamelCase: 'oAuth',
    ownerKey: 'oAuthCredential',
    relation: {
      expression: 'r.one.iamAccount({ from: r.oAuthCredential.impersonatorAccountId, to: r.iamAccount.id })',
      label: 'impersonatorAccount',
    },
  },
] as const;

const DISABLED_GUARDS = ['AuthenticationDisabledAdapterGuard', 'AuthorizationDisabledAdapterGuard'];
const IAM_GUARDS = ['AuthenticationJwtGuard', 'AuthorizationPermissionsGuard'];

/**
 * Restore the golden-reference guards in `@aurora/decorators/auth.decorator.ts`: the application
 * packager writes the disabled guards there, so without this every `@Auth` endpoint stays open.
 *
 * Two states are recognised: the scaffold's disabled pair (rewritten) and the JWT/permissions pair
 * (no-op, so a second run changes nothing). Any other state throws naming the file: a silent skip
 * would ship open endpoints.
 */
export function restoreAuthGuards(sourceFile: SourceFile): void {
  const file = sourceFile.getBaseName();
  const call = CallExpressionDriver.findCallExpression(sourceFile, 'UseGuards');
  if (!call) {
    throw new Error(`${file}: no UseGuards(...) call found; cannot restore the authentication guards.`);
  }

  const guards = call.getArguments().map((argument) => argument.getText());
  const is = (expected: string[]) => guards.length === expected.length && expected.every((g, i) => g === guards[i]);
  if (is(IAM_GUARDS)) return;
  if (!is(DISABLED_GUARDS)) {
    throw new Error(
      `${file}: UseGuards(${guards.join(', ')}) is neither the disabled guards of the scaffold nor ${IAM_GUARDS.join(' + ')}; refusing to rewrite it.`,
    );
  }

  CallExpressionDriver.removeAllArguments(call);
  for (const guard of IAM_GUARDS) CallExpressionDriver.addArgument(call, guard);
  ImportDriver.createImportItems(sourceFile, '@aurora/modules/index.js', IAM_GUARDS);
  for (const guard of DISABLED_GUARDS) {
    ImportDriver.removeUnusedNamedImport(sourceFile, '@aurorajs.dev/core-back', guard);
  }

  sourceFile.saveSync();
}

/** The two local no-IAM bindings of `AuthenticationModule`: adapter class, its source and the token it binds. */
const LOCAL_AUTHENTICATION_DEFAULTS = [
  {
    adapter: 'AnonymousAccountLoaderAdapter',
    adapterImport: './infrastructure/strategies/local-provider/anonymous-account-loader.adapter.js',
    token: 'ACCOUNT_LOADER',
  },
  {
    adapter: 'NullAccessTokenStateReaderAdapter',
    adapterImport: './infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.js',
    token: 'ACCESS_TOKEN_STATE_READER',
  },
] as const;

/** True when `element` is a `{ provide: <token>, ... }` provider object. */
function isProviderBinding(element: import('ts-morph').Node, token: string): boolean {
  return (
    element.getKindName() === 'ObjectLiteralExpression' &&
    (element as import('ts-morph').ObjectLiteralExpression)
      .getProperty('provide')
      ?.getText()
      .replaceAll(/\s/g, '') === `provide:${token}`
  );
}

/**
 * Remove the scaffold's local `ACCOUNT_LOADER` / `ACCESS_TOKEN_STATE_READER` defaults from
 * `AuthenticationModule`: a provider bound inside the module beats the one the global
 * `BridgesModule` exports, so the real iam / o-auth adapters would never be resolved.
 *
 * Per default, both halves present (class entry + `{ provide, useExisting }`) are removed with
 * their imports, both absent is a no-op (second run). One half only throws naming the file.
 */
export function removeLocalAuthenticationDefaults(sourceFile: SourceFile): void {
  const file = sourceFile.getBaseName();
  const args = DecoratorDriver.getClassDecoratorArguments(sourceFile, 'AuthenticationModule', 'Module');
  const providers = getInitializer(args.getProperty('providers') as import('ts-morph').PropertyAssignment);
  if (!providers) throw new Error(`${file}: AuthenticationModule has no @Module providers array.`);

  for (const { adapter, adapterImport, token } of LOCAL_AUTHENTICATION_DEFAULTS) {
    const elements = providers.getElements();
    const hasClass = elements.some((el) => el.getText() === adapter);
    const hasBinding = elements.some((el) => isProviderBinding(el, token));
    if (hasClass !== hasBinding) {
      throw new Error(
        `${file}: AuthenticationModule registers ${hasClass ? adapter : `the ${token} binding`} but not ${hasClass ? `the ${token} binding` : adapter}; expected both or neither.`,
      );
    }

    if (!hasClass) continue;
    DecoratorDriver.removeDecoratorAdapter(sourceFile, 'AuthenticationModule', 'Module', 'providers', token);
    ArrayDriver.removeItem(providers, adapter);
    ImportDriver.removeUnusedNamedImport(sourceFile, adapterImport, adapter);
    ImportDriver.removeUnusedNamedImport(sourceFile, './domain/ports/index.js', token);
  }

  sourceFile.saveSync();
}

/** The eight bridge provider files `tools` ships under `@bridges/providers/`, without extension. */
const TOOLS_BRIDGE_FILES = [
  'tools-custom-field-definition-reader.bridge',
  'tools-custom-field-entity-registrar.bridge',
  'tools-custom-field-seeder.bridge',
  'tools-custom-field-value-store.bridge',
  'tools-key-value-config.bridge',
  'tools-key-value-seeder.bridge',
  'tools-mailbox-inbound.bridge',
  'tools-mailbox-sender.bridge',
] as const;

/**
 * The eleven `tools` aggregates the masked-property field-schema registry needs. Declared here
 * because the package ships no `*.aurora.yaml` the CLI could read them from.
 */
const TOOLS_AGGREGATES = [
  { aggregateName: 'ToolsAssistantConversation', moduleName: 'assistant-conversation' },
  { aggregateName: 'ToolsAssistantUsage', moduleName: 'assistant-usage' },
  { aggregateName: 'ToolsAssistantUsagePolicy', moduleName: 'assistant-usage-policy' },
  { aggregateName: 'ToolsCustomFieldDefinition', moduleName: 'custom-field-definition' },
  { aggregateName: 'ToolsCustomFieldEntity', moduleName: 'custom-field-entity' },
  { aggregateName: 'ToolsCustomFieldGroup', moduleName: 'custom-field-group' },
  { aggregateName: 'ToolsCustomFieldOption', moduleName: 'custom-field-option' },
  { aggregateName: 'ToolsKeyValue', moduleName: 'key-value' },
  { aggregateName: 'ToolsMailbox', moduleName: 'mailbox' },
  { aggregateName: 'ToolsMigration', moduleName: 'migration' },
  { aggregateName: 'ToolsProcedure', moduleName: 'procedure' },
] as const;

/**
 * Idempotently wire the `tools` bounded context into the backend composition root. Shared by the
 * `tools` and `identity` installers (`o-auth` reads the `tools` key-value store at runtime, so
 * identity needs the same wiring whatever the install order).
 *
 * `ToolsModule` goes through `BridgesModule` only, like `IamModule` and `OAuthModule`; it is not
 * declared in `app.module.ts`. Tokens are imported from their module barrels (HR-BARRELS-002),
 * and exported as Symbols only (HR-BRIDGES-002). Without the two Drizzle registrations the
 * `tools` tables are absent from `auroraDrizzleSchema` and no `tools` query can run; both
 * registrations are no-ops when their anchor file is missing.
 */
export async function wireToolsBackend(
  ctx: PackageInstallerContext,
): Promise<void> {
  const sourceFile = ctx.sourceFile('@bridges', 'bridges.module.ts');

  ImportDriver.createImportItems(sourceFile, '@api/tools/tools.module.js', [
    'ToolsModule',
  ]);
  ImportDriver.createImportItems(sourceFile, '@bridges/tools/key-value/index.js', [
    'TOOLS_KEY_VALUE_CONFIG',
    'TOOLS_KEY_VALUE_SEEDER',
  ]);
  ImportDriver.createImportItems(sourceFile, '@bridges/tools/custom-field/index.js', [
    'TOOLS_CUSTOM_FIELD_DEFINITION_READER',
    'TOOLS_CUSTOM_FIELD_SEEDER',
    'TOOLS_CUSTOM_FIELD_VALUE_STORE',
  ]);
  ImportDriver.createImportItems(
    sourceFile,
    '@bridges/tools/custom-field-entity/index.js',
    ['TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR'],
  );
  ImportDriver.createImportItems(sourceFile, '@bridges/tools/mailbox/index.js', [
    'TOOLS_MAILBOX_INBOUND',
    'TOOLS_MAILBOX_SENDER',
  ]);
  ImportDriver.createImportItems(sourceFile, '@bridges/providers/index.js', [
    'toolsCustomFieldDefinitionReaderBridge',
    'toolsCustomFieldEntityRegistrarBridge',
    'toolsCustomFieldSeederBridge',
    'toolsCustomFieldValueStoreBridge',
    'toolsKeyValueConfigBridge',
    'toolsKeyValueSeederBridge',
    'toolsMailboxInboundBridge',
    'toolsMailboxSenderBridge',
  ]);

  const addToModule = (property: 'exports' | 'imports' | 'providers', element: string) =>
    DecoratorDriver.addModuleDecoratorProperty(
      sourceFile,
      'BridgesModule',
      'Module',
      property,
      element,
    );

  addToModule('imports', 'ToolsModule');
  for (const bridge of [
    'toolsKeyValueConfigBridge',
    'toolsKeyValueSeederBridge',
    'toolsCustomFieldDefinitionReaderBridge',
    'toolsCustomFieldEntityRegistrarBridge',
    'toolsCustomFieldSeederBridge',
    'toolsCustomFieldValueStoreBridge',
    'toolsMailboxInboundBridge',
    'toolsMailboxSenderBridge',
  ]) {
    addToModule('providers', bridge);
  }

  for (const token of [
    'TOOLS_KEY_VALUE_CONFIG',
    'TOOLS_KEY_VALUE_SEEDER',
    'TOOLS_CUSTOM_FIELD_DEFINITION_READER',
    'TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR',
    'TOOLS_CUSTOM_FIELD_SEEDER',
    'TOOLS_CUSTOM_FIELD_VALUE_STORE',
    'TOOLS_MAILBOX_INBOUND',
    'TOOLS_MAILBOX_SENDER',
  ]) {
    addToModule('exports', token);
  }

  sourceFile.saveSync();

  ensureBridgesProvidersExports(ctx.cwd, TOOLS_BRIDGE_FILES);

  const codeWriter = ctx.codeWriterFor('tools');
  await codeWriter.registerBcInDrizzleAggregation('tools');
  for (const { aggregateName, moduleName } of TOOLS_AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName: 'tools',
      hasCustomFields: false,
      moduleName,
    });
  }
}

/**
 * Add the given bridge files to `src/@bridges/providers/index.ts` as
 * `export * from './<file>.js';` lines, appending only the missing ones.
 *
 * The barrel is shared by every package that ships bridges (identity, tools), so each installer
 * extends it and none rewrites it: a fixed-content overwrite would drop the lines another
 * package already added. Creates the file (and its directory) when absent.
 *
 * @param files bridge file names without extension, e.g. `account-loader.bridge`.
 */
export function ensureBridgesProvidersExports(
  workspaceDir: string,
  files: readonly string[],
): void {
  ensureBarrelExports(join(workspaceDir, 'src', '@bridges', 'providers', 'index.ts'), files);
}

/**
 * Append `export * from './<module>.js';` lines to a barrel, only the missing ones, never
 * rewriting what is there (a stub `export {};` or another package's lines stay). Creates the file
 * and its directory when absent.
 *
 * @param modules sibling file names without extension, e.g. `sap-queue.constants`.
 */
export function ensureBarrelExports(barrelPath: string, modules: readonly string[]): void {
  fs.mkdirSync(dirname(barrelPath), { recursive: true });

  const existing = fs.existsSync(barrelPath) ? fs.readFileSync(barrelPath, 'utf8') : '';
  const missing = modules
    .map((module) => `export * from './${module}.js';`)
    .filter((line) => !existing.split('\n').some((l) => l.trim() === line));
  if (missing.length === 0) return;

  const separator = existing === '' || existing.endsWith('\n') ? '' : '\n';
  fs.writeFileSync(barrelPath, `${existing}${separator}${missing.join('\n')}\n`, 'utf8');
}

/**
 * One BullMQ queue and the constants holding its retention policy and its worker concurrency, as
 * the registry lists them.
 */
export interface QueueRegistration {
  completedRetention: string;
  /** The constant the queue's `@Processor` takes its `concurrency` from. */
  concurrency: string;
  failedRetention: string;
  /** The queue-name constant, e.g. `SAP_SYNC_QUEUE`. */
  name: string;
}

/** Look through `as` / `satisfies` / parentheses wrappers down to the wrapped expression. */
function unwrapExpression(node: Node): Node {
  let current = node;
  while (
    Node.isAsExpression(current) ||
    Node.isSatisfiesExpression(current) ||
    Node.isParenthesizedExpression(current)
  ) {
    current = current.getExpression();
  }

  return current;
}

/**
 * Add queues to `@app/queue-manager/queue-registry.providers.ts`: the constants are imported from
 * `constantsImportPath`, each name joins the `QUEUE_NAMES_TOKEN` list and gets an entry in the
 * `QUEUE_RETENTION_TOKEN` and `QUEUE_CONCURRENCY_TOKEN` maps. Additive and idempotent: an entry already present is skipped, so it
 * works on the empty registry `queue-manager` ships and on one another package extended.
 */
export function registerQueuesInQueueRegistry(
  ctx: PackageInstallerContext,
  options: { constantsImportPath: string; queues: readonly QueueRegistration[] },
): void {
  const sourceFile = ctx.sourceFile('@app', 'queue-manager', 'queue-registry.providers.ts');

  const providers = unwrapExpression(
    sourceFile.getVariableDeclarationOrThrow('QUEUE_REGISTRY_PROVIDERS').getInitializerOrThrow(),
  );
  if (!Node.isArrayLiteralExpression(providers)) {
    throw new TypeError('QUEUE_REGISTRY_PROVIDERS must be an array literal');
  }

  const useValueOf = (token: string): Node => {
    const provider = providers
      .getElements()
      .find(
        (element) =>
          Node.isObjectLiteralExpression(element) &&
          element.getProperty('provide')?.getText() === `provide: ${token}`,
      );
    const useValue = provider && Node.isObjectLiteralExpression(provider) && provider.getProperty('useValue');
    if (!useValue || !Node.isPropertyAssignment(useValue)) {
      throw new TypeError(`QUEUE_REGISTRY_PROVIDERS has no \`${token}\` provider with a useValue`);
    }

    return unwrapExpression(useValue.getInitializerOrThrow());
  };

  const names = useValueOf('QUEUE_NAMES_TOKEN');
  const retention = useValueOf('QUEUE_RETENTION_TOKEN');
  const concurrency = useValueOf('QUEUE_CONCURRENCY_TOKEN');
  if (
    !Node.isArrayLiteralExpression(names) ||
    !Node.isObjectLiteralExpression(retention) ||
    !Node.isObjectLiteralExpression(concurrency)
  ) {
    throw new TypeError(
      'QUEUE_NAMES_TOKEN must hold an array, QUEUE_RETENTION_TOKEN and QUEUE_CONCURRENCY_TOKEN an object',
    );
  }

  ImportDriver.createImportItems(
    sourceFile,
    options.constantsImportPath,
    options.queues
      .flatMap((queue) => [
        queue.completedRetention,
        queue.concurrency,
        queue.failedRetention,
        queue.name,
      ])
      .sort(),
  );

  for (const { completedRetention, concurrency: concurrencyConstant, failedRetention, name } of options.queues) {
    if (!names.getElements().some((element) => element.getText() === name)) {
      names.addElement(name);
    }

    const key = `[${name}]`;
    if (!retention.getProperties().some((property) => property.getText().startsWith(key))) {
      retention.addPropertyAssignment({
        initializer: `{ completed: ${completedRetention}, failed: ${failedRetention} }`,
        name: key,
      });
    }

    if (!concurrency.getProperties().some((property) => property.getText().startsWith(key))) {
      concurrency.addPropertyAssignment({ initializer: concurrencyConstant, name: key });
    }
  }

  sourceFile.saveSync();
}

/**
 * Idempotently set a `KEY = value` line in `<workspaceDir>/.env`.
 *
 * - If the key line exists → replace its value, preserve any inline `# comment`.
 * - If absent → append `KEY = value` at EOF.
 * - Idempotent: re-running yields the same file (design D4).
 */
export function setEnvValue(
  workspaceDir: string,
  key: string,
  value: string,
): void {
  const envPath = join(workspaceDir, '.env');
  const raw = fs.readFileSync(envPath, 'utf8');

  // Escape special RegExp characters in the key so that dots, dashes, etc.
  // are treated as literals and cannot alter the match pattern.
  const escapedKey = key.replaceAll(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`);

  // Pattern: match `KEY = <current-value>` optionally followed by ` # anything`
  const lineRegex = new RegExp(
    `^(${escapedKey}\\s*=\\s*)([^#\\n]*)(#[^\\n]*)?$`,
    'm',
  );
  const match = lineRegex.exec(raw);

  if (match) {
    // Replace only the value portion, preserve the inline comment if present.
    const prefix = match[1]; // e.g. "OAUTH_STRATEGY = "
    const comment = match[3] ?? ''; // e.g. "# options: none | aurora-hub | local-provider"
    const newLine = comment
      ? `${prefix}${value} ${comment.trim()}`
      : `${prefix}${value}`;
    // Use the function form of replace() to prevent `$`-based substitution
    // in `newLine` (e.g. a value of "foo$1bar" would otherwise be mangled).
    const updated = raw.replace(lineRegex, () => newLine);
    fs.writeFileSync(envPath, updated, 'utf8');
  } else {
    // Key not found — append at EOF (ensure single newline before)
    const separator = raw.endsWith('\n') ? '' : '\n';
    fs.writeFileSync(envPath, `${raw}${separator}${key} = ${value}\n`, 'utf8');
  }
}

/** Frame the lines in a double-line box, framed by a blank line above and below. */
export function renderBanner(lines: string[]): string {
  const width = Math.max(...lines.map((line) => line.length));
  const row = (line: string) => `║  ${line.padEnd(width)}  ║`;

  return `
╔${'═'.repeat(width + 4)}╗
${lines.map((line) => row(line)).join('\n')}
╚${'═'.repeat(width + 4)}╝
`;
}
