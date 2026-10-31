/**
 * Backend `tools` and `identity` installers, end to end against a temp backend workspace.
 * The helpers have their own suites (`package-helpers.*.test.ts`); what is pinned here is what
 * only the installers decide: which helpers they call, in which order, and that installing
 * `tools` then `identity` converges on one wiring.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, type ObjectLiteralExpression, Project, type PropertyAssignment, QuoteKind, SyntaxKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installIdentity from '../../../src/generator/packages/installers/identity.js';
import installTools from '../../../src/generator/packages/installers/tools.js';

const BRIDGES_MODULE = `import { Global, Module } from '@nestjs/common';

@Global()
@Module({
  imports: [],
  providers: [
],
  exports: [
],
})
export class BridgesModule {}
`;

const importsOf = (text: string) => text.split('\n').filter((l) => l.startsWith('import'));
const specifiers = (lines: string[]) => lines.map((l) => /from '([^']+)'/.exec(l)?.[1]);

/** `@Auth` as the application packager writes it: the disabled guards of the no-IAM scaffold. */
const SCAFFOLD_AUTH_DECORATOR = `import { Permissions, AuthenticationDisabledAdapterGuard, AuthorizationDisabledAdapterGuard } from '@aurorajs.dev/core-back';
import { applyDecorators, UseGuards } from '@nestjs/common';

export function Auth(...permissions: string[]): MethodDecorator & ClassDecorator {
  return applyDecorators(
    Permissions(...permissions),
    UseGuards(AuthenticationDisabledAdapterGuard, AuthorizationDisabledAdapterGuard),
  );
}
`;

/** `AuthenticationModule` as the application packager writes it: two local no-IAM bindings. */
const SCAFFOLD_AUTHENTICATION_MODULE = `import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { HUB_SESSION_MANAGER, JWT_SIGNER, ACCESS_TOKEN_STATE_READER, ACCOUNT_LOADER } from './domain/ports/index.js';
import { AccessTokenLivenessService } from './infrastructure/strategies/access-token-liveness.service.js';
import { AuthenticationCacheInvalidatorAdapter } from './infrastructure/strategies/authentication-cache-invalidator.adapter.js';
import { AnonymousAccountLoaderAdapter } from './infrastructure/strategies/local-provider/anonymous-account-loader.adapter.js';
import { NullAccessTokenStateReaderAdapter } from './infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.js';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
  providers: [
    AuthenticationCacheInvalidatorAdapter,
    AccessTokenLivenessService,
      AnonymousAccountLoaderAdapter,
      { provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter },
      NullAccessTokenStateReaderAdapter,
      { provide: ACCESS_TOKEN_STATE_READER, useExisting: NullAccessTokenStateReaderAdapter }
],
  exports: [
    JWT_SIGNER,
    HUB_SESSION_MANAGER,
    AuthenticationCacheInvalidatorAdapter,
    AccessTokenLivenessService,
  ],
})
export class AuthenticationModule {}
`;

describe('backend installers — tools and identity', () => {
  let root: string;
  let originalCwd: string;
  let backendDir: string;
  let execCalls: string[];

  const src = (...segments: string[]) => join(backendDir, 'src', ...segments);
  const read = (...segments: string[]) => fs.readFileSync(src(...segments), 'utf8');

  function write(content: string, ...segments: string[]): void {
    fs.mkdirSync(join(src(...segments), '..'), { recursive: true });
    fs.writeFileSync(src(...segments), content, 'utf8');
  }

  function buildContext(options: { preloadFromTsConfig?: boolean } = {}): PackageInstallerContext {
    // The settings the real installer contexts use (single quotes, no trailing commas).
    const project = new Project({
      compilerOptions: { allowJs: true, skipLibCheck: true },
      manipulationSettings: {
        indentationText: IndentationText.TwoSpaces,
        newLineKind: NewLineKind.LineFeed,
        quoteKind: QuoteKind.Single,
        usePrefixAndSuffixTextForRename: false,
        useTrailingCommas: false,
      },
      // Production (`back.handler.ts`) loads every src file from the tsconfig at context creation.
      ...(options.preloadFromTsConfig
        ? { tsConfigFilePath: join(backendDir, 'tsconfig.json') }
        : { skipAddingFilesFromTsConfig: true }),
    });
    return {
      codeWriterFor: (boundedContextName: string) =>
        new CodeWriter({
          aggregateName: '',
          apiDirectory: 'api',
          appDirectory: '@app',
          boundedContextName,
          hasI18n: false,
          moduleName: '',
          moduleNames: '',
          srcDirectory: 'backend/src',
        }),
      cwd: backendDir,
      async exec(cmd: string, args: string[]) {
        execCalls.push([cmd, ...args].join(' '));
      },
      async install() {},
      project,
      sourceFile: (...segments: string[]) => project.addSourceFileAtPath(src(...segments)),
    };
  }

  function arrayTexts(propertyName: string): string[] {
    const project = new Project({ skipAddingFilesFromTsConfig: true });
    const sf = project.addSourceFileAtPath(src('@bridges', 'bridges.module.ts'));
    const args = sf
      .getClass('BridgesModule')!
      .getDecorator('Module')!
      .getArguments()[0] as import('ts-morph').ObjectLiteralExpression;
    const prop = args.getProperty(propertyName) as import('ts-morph').PropertyAssignment;
    return (prop.getInitializer() as import('ts-morph').ArrayLiteralExpression)
      .getElements()
      .map((el) => el.getText().trim());
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-installers-'));
    backendDir = join(root, 'backend');
    execCalls = [];
    write(BRIDGES_MODULE, '@bridges', 'bridges.module.ts');
    write(
      `export const auroraDrizzleSchema = {};\n\nconst crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({\n}));\n\nexport const auroraDrizzleRelations = {};\n`,
      '@config',
      'drizzle',
      'aurora-drizzle-schema.ts',
    );
    write(
      `import { FieldSchema } from '@aurorajs.dev/core-back';\n\nexport const auroraFieldSchemas: Record<string, FieldSchema[]> = {};\n`,
      '@config',
      'drizzle',
      'aurora-field-schemas.ts',
    );
    write(SCAFFOLD_AUTH_DECORATOR, '@aurora', 'decorators', 'auth.decorator.ts');
    write(
      SCAFFOLD_AUTHENTICATION_MODULE,
      '@aurora',
      'modules',
      'authentication',
      'authentication.module.ts',
    );
    fs.writeFileSync(join(backendDir, 'tsconfig.json'), '{}', 'utf8');
    fs.writeFileSync(join(backendDir, '.env'), 'OAUTH_STRATEGY = none # options\n', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  describe('tools', () => {
    it('wires tools, formats the touched files, then regenerates the GraphQL typings last', async () => {
      await installTools(buildContext());

      expect(read('@bridges', 'bridges.module.ts')).to.include('ToolsModule');
      expect(read('@config', 'drizzle', 'aurora-drizzle-schema.ts')).to.include('...toolsSchema');
      expect(execCalls, 'a format pass and the typings run').to.have.length(2);
      expect(execCalls[0]).to.match(/^npx prettier --write /);
      expect(execCalls[0]).to.include('src/@bridges/bridges.module.ts');
      expect(execCalls[0]).to.include('src/@bridges/providers/index.ts');
      expect(execCalls[0]).to.include('src/@config/drizzle/aurora-drizzle-schema.ts');
      expect(execCalls[0]).to.include('src/@config/drizzle/aurora-field-schemas.ts');
      expect(execCalls[1]).to.equal('npx ts-node generate-typings');
    });

    it('does not touch app.module.ts: ToolsModule goes through BridgesModule only', async () => {
      write("import { Module } from '@nestjs/common';\n@Module({ imports: [] })\nexport class AppModule {}\n", 'app.module.ts');
      const before = read('app.module.ts');

      await installTools(buildContext());

      expect(read('app.module.ts')).to.equal(before);
    });

    it('tells the user the assistant needs ANTHROPIC_API_KEY in backend/.env, without a boot claim', async () => {
      const banner = (await installTools(buildContext())) as string;

      expect(banner).to.include('ANTHROPIC_API_KEY');
      expect(banner).to.include('backend/.env');
      expect(banner).not.to.match(/does not boot/);
    });
  });

  describe('identity', () => {
    it('wires the seven identity bridges and the eight tools bridges, with no seeder bridge', async () => {
      await installIdentity(buildContext());

      const text = read('@bridges', 'bridges.module.ts');
      for (const name of [
        'IamModule',
        'OAuthModule',
        'ToolsModule',
        'iamClientReaderBridge',
        'credentialVerifierBridge',
        'accountLoaderBridge',
        'accountCacheInvalidatorBridge',
        'iamAccountSessionRevokerBridge',
        'accessTokenStateReaderBridge',
        'oAuthSecondFactorBridge',
        'OAUTH_SECOND_FACTOR',
        'toolsKeyValueConfigBridge',
        'toolsCustomFieldEntityRegistrarBridge',
        'toolsCustomFieldValueStoreBridge',
        'TOOLS_CUSTOM_FIELD_VALUE_STORE',
        'TOOLS_KEY_VALUE_CONFIG',
        'toolsMailboxInboundBridge',
        'toolsMailboxSenderBridge',
        'TOOLS_MAILBOX_INBOUND',
        'TOOLS_MAILBOX_SENDER',
        'IAM_CLIENT_READER',
      ]) {
        expect(text, name).to.include(name);
      }

      // `tools-key-value-seeder` is legitimate: only the two IAM seeder entries are gone.
      expect(text).to.not.match(/IAM_(BOUNDED_CONTEXT|PERMISSION)_SEEDER|iam(BoundedContext|Permission)SeederBridge/);
    });

    it('registers the seven identity bridge files and the eight tools ones in the providers barrel', async () => {
      await installIdentity(buildContext());

      const lines = read('@bridges', 'providers', 'index.ts')
        .split('\n')
        .filter((l) => l.startsWith('export'));
      expect(lines).to.have.length(15);
      expect(lines).to.include("export * from './iam-client-reader.bridge.js';");
      expect(lines).to.include("export * from './account-cache-invalidator.bridge.js';");
      expect(lines).to.include("export * from './iam-account-session-revoker.bridge.js';");
      expect(lines).to.include("export * from './access-token-state-reader.bridge.js';");
      expect(lines).to.include("export * from './o-auth-second-factor.bridge.js';");
      expect(lines).to.include("export * from './tools-key-value-seeder.bridge.js';");
      expect(lines).to.include("export * from './tools-custom-field-seeder.bridge.js';");
      expect(lines).to.include("export * from './tools-custom-field-value-store.bridge.js';");
      expect(lines).to.include("export * from './tools-mailbox-inbound.bridge.js';");
      expect(lines).to.include("export * from './tools-mailbox-sender.bridge.js';");
    });

    it('runs the typings regeneration after every wiring and format step', async () => {
      await installIdentity(buildContext());

      expect(execCalls.at(-1)).to.equal('npx ts-node generate-typings');
      expect(execCalls[0]).to.match(/^npx prettier --write /);
    });
  });

  describe('identity — cross-BC Drizzle relations', () => {
    const AGGREGATION = ['@config', 'drizzle', 'aurora-drizzle-schema.ts'] as const;

    /** Text of `crossBcRelations.<owner>.<label>` in the aggregation file, whitespace-normalised. */
    function crossBcRelation(owner: string, label: string): string {
      const sf = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(src(...AGGREGATION));
      const call = sf
        .getVariableDeclarationOrThrow('crossBcRelations')
        .getInitializerIfKindOrThrow(SyntaxKind.CallExpression);
      const arrow = call.getArguments()[1].asKindOrThrow(SyntaxKind.ArrowFunction);
      const root = arrow.getBody().asKindOrThrow(SyntaxKind.ParenthesizedExpression).getExpression() as ObjectLiteralExpression;
      const ownerObj = (root.getPropertyOrThrow(owner) as PropertyAssignment).getInitializerIfKindOrThrow(
        SyntaxKind.ObjectLiteralExpression,
      );
      return (ownerObj.getPropertyOrThrow(label) as PropertyAssignment).getInitializerOrThrow().getText().replaceAll(/\s+/g, ' ');
    }

    it('declares the three iam <-> o-auth relations in crossBcRelations', async () => {
      await installIdentity(buildContext());

      expect(crossBcRelation('iamAccount', 'client')).to.equal(
        'r.one.oAuthClient({ from: r.iamAccount.clientId, to: r.oAuthClient.id })',
      );
      expect(crossBcRelation('oAuthCredential', 'account')).to.equal(
        'r.one.iamAccount({ from: r.oAuthCredential.accountId, to: r.iamAccount.id })',
      );
      expect(crossBcRelation('oAuthCredential', 'impersonatorAccount')).to.equal(
        'r.one.iamAccount({ from: r.oAuthCredential.impersonatorAccountId, to: r.iamAccount.id })',
      );
    });

    it('merges them into auroraDrizzleRelations so they take effect', async () => {
      await installIdentity(buildContext());

      const text = read(...AGGREGATION).replaceAll(/\s+/g, ' ');
      expect(text).to.match(/iamAccount: \{ \.\.\.iamRelations\.iamAccount, relations: \{ \.\.\.iamRelations\.iamAccount\.relations, \.\.\.crossBcRelations\.iamAccount\.relations,? \}/);
      expect(text).to.include('...oAuthRelations.oAuthCredential.relations');
      expect(text).to.include('...crossBcRelations.oAuthCredential.relations');
    });

    it('adds no other cross-BC relation than the three', async () => {
      await installIdentity(buildContext());

      expect(read(...AGGREGATION).match(/r\.(one|many)\./g)).to.have.length(3);
    });

    it('leaves the aggregation file byte-identical on a second run', async () => {
      await installIdentity(buildContext());
      const first = read(...AGGREGATION);

      await installIdentity(buildContext());

      expect(read(...AGGREGATION)).to.equal(first);
    });

    it('keeps the BC spreads and imports when the context preloads the project like production', async () => {
      await installIdentity(buildContext({ preloadFromTsConfig: true }));

      const text = read(...AGGREGATION);
      for (const name of ['iamSchema', 'iamRelations', 'oAuthSchema', 'oAuthRelations', 'toolsSchema', 'toolsRelations']) {
        expect(text, `spread ${name}`).to.match(new RegExp(`\\.\\.\\.${name}\\b`));
        expect(text, `import ${name}`).to.match(new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from '@app/`));
      }

      expect(crossBcRelation('iamAccount', 'client')).to.include('r.oAuthClient.id');
      expect(text.replaceAll(/\s+/g, ' ')).to.include('...crossBcRelations.iamAccount.relations');
      expect(text.replaceAll(/\s+/g, ' ')).to.include('...crossBcRelations.oAuthCredential.relations');
    });

    it('fails naming the aggregation file when crossBcRelations cannot be anchored', async () => {
      write(`export const auroraDrizzleSchema = {};\n\nexport const auroraDrizzleRelations = {};\n`, ...AGGREGATION);

      let error: Error | undefined;
      try {
        await installIdentity(buildContext());
      } catch (error_) {
        error = error_ as Error;
      }

      expect(error?.message).to.include('crossBcRelations');
    });
  });

  describe('identity — authentication defaults', () => {
    const AUTH_DECORATOR = ['@aurora', 'decorators', 'auth.decorator.ts'] as const;
    const AUTH_MODULE = ['@aurora', 'modules', 'authentication', 'authentication.module.ts'] as const;

    it('restores the JWT and permissions guards in @Auth and drops the disabled ones', async () => {
      await installIdentity(buildContext());

      const text = read(...AUTH_DECORATOR);
      expect(text).to.include('UseGuards(AuthenticationJwtGuard, AuthorizationPermissionsGuard)');
      expect(text).to.include("from '@aurora/modules/index.js'");
      expect(text).to.not.match(/AuthenticationDisabledAdapterGuard|AuthorizationDisabledAdapterGuard/);
      expect(text, 'Permissions stays imported from core-back').to.match(
        /import \{ Permissions \} from '@aurorajs\.dev\/core-back'/,
      );
    });

    it('leaves auth.decorator.ts byte-identical on a second run', async () => {
      await installIdentity(buildContext());
      const first = read(...AUTH_DECORATOR);

      await installIdentity(buildContext());

      expect(read(...AUTH_DECORATOR)).to.equal(first);
    });

    it('fails naming auth.decorator.ts when the decorator has no UseGuards call', async () => {
      write("export function Auth() {\n  return () => {};\n}\n", ...AUTH_DECORATOR);

      let error: Error | undefined;
      try {
        await installIdentity(buildContext());
      } catch (error_) {
        error = error_ as Error;
      }

      expect(error?.message).to.include('auth.decorator.ts');
      expect(error?.message).to.include('UseGuards');
    });

    it('fails naming auth.decorator.ts when the guards are neither the disabled nor the JWT pair', async () => {
      write(
        SCAFFOLD_AUTH_DECORATOR.replace(
          'UseGuards(AuthenticationDisabledAdapterGuard, AuthorizationDisabledAdapterGuard)',
          'UseGuards(CustomGuard)',
        ),
        ...AUTH_DECORATOR,
      );

      let error: Error | undefined;
      try {
        await installIdentity(buildContext());
      } catch (error_) {
        error = error_ as Error;
      }

      expect(error?.message).to.include('auth.decorator.ts');
      expect(error?.message).to.include('CustomGuard');
      expect(read(...AUTH_DECORATOR), 'a failed install must not rewrite the file').to.include(
        'UseGuards(CustomGuard)',
      );
    });

    it('removes both local bindings, their adapter registrations and their imports from AuthenticationModule', async () => {
      await installIdentity(buildContext());

      const text = read(...AUTH_MODULE);
      expect(text).to.not.match(
        /AnonymousAccountLoaderAdapter|NullAccessTokenStateReaderAdapter|ACCOUNT_LOADER|ACCESS_TOKEN_STATE_READER/,
      );
      expect(text, 'the entries that are not local defaults stay').to.include(
        'AuthenticationCacheInvalidatorAdapter,\n    AccessTokenLivenessService',
      );
      expect(text, 'the surviving token import stays').to.include(
        "import { HUB_SESSION_MANAGER, JWT_SIGNER } from './domain/ports/index.js';",
      );
    });

    it('adds no import to AuthenticationModule', async () => {
      const before = importsOf(read(...AUTH_MODULE));

      await installIdentity(buildContext());

      const after = importsOf(read(...AUTH_MODULE));
      expect(specifiers(after).filter((s) => !specifiers(before).includes(s))).to.deep.equal([]);
    });

    it('leaves AuthenticationModule byte-identical on a second run', async () => {
      await installIdentity(buildContext());
      const first = read(...AUTH_MODULE);

      await installIdentity(buildContext());

      expect(read(...AUTH_MODULE)).to.equal(first);
    });

    it('fails naming authentication.module.ts when only one half of a local binding is present', async () => {
      write(
        SCAFFOLD_AUTHENTICATION_MODULE.replace(
          '      { provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter },\n',
          '',
        ),
        ...AUTH_MODULE,
      );

      let error: Error | undefined;
      try {
        await installIdentity(buildContext());
      } catch (error_) {
        error = error_ as Error;
      }

      expect(error?.message).to.include('authentication.module.ts');
      expect(error?.message).to.include('ACCOUNT_LOADER');
    });
  });

  describe('identity — post-install banner', () => {
    it('tells the user to run catalyst keys from the project root, then pnpm db:generate', async () => {
      const banner = (await installIdentity(buildContext())) as string;

      const keysStep = banner.split('\n').find((line) => line.includes('RSA keypair'))!;
      expect(keysStep).to.include('project root');
      expect(keysStep).to.not.include('backend workspace');
      expect(banner).to.match(/pnpm db:generate --name/);
      expect(banner.indexOf('catalyst keys')).to.be.lessThan(banner.indexOf('pnpm db:generate'));
    });

    it('tells the user identity requires the mailer, with every SMTP key, before the restart', async () => {
      const banner = (await installIdentity(buildContext())) as string;

      expect(banner).to.include('MAILER_ENABLED=true');
      for (const key of ['MAILER_HOST', 'MAILER_PORT', 'MAILER_USER', 'MAILER_PASSWORD', 'MAILER_SECURE', 'MAILER_FROM']) {
        expect(banner, key).to.include(key);
      }

      expect(banner.indexOf('MAILER_ENABLED')).to.be.lessThan(banner.indexOf('Restart the backend'));
    });

    it('keeps every banner row the same width', async () => {
      const banner = (await installIdentity(buildContext())) as string;

      const rows = banner.split('\n').filter((line) => /^[║╔╚]/.test(line));
      expect(new Set(rows.map((row) => [...row].length)).size).to.equal(1);
    });

    it('does not run keys, a migration generation or a seeder', async () => {
      await installIdentity(buildContext());

      expect(execCalls.join('\n')).to.not.match(/keys|db:generate|seed/);
    });
  });

  describe('identity — Drizzle aggregators', () => {
    const IAM_AGGREGATES = [
      ['IamAccount', 'account'],
      ['IamBoundedContext', 'bounded-context'],
      ['IamPermission', 'permission'],
      ['IamPermissionRole', 'permission-role'],
      ['IamRole', 'role'],
      ['IamRoleAccount', 'role-account'],
      ['IamTag', 'tag'],
      ['IamTenant', 'tenant'],
      ['IamTenantAccount', 'tenant-account'],
      ['IamUser', 'user'],
    ] as const;
    const OAUTH_AGGREGATES = [
      ['OAuthAccessToken', 'access-token'],
      ['OAuthApplication', 'application'],
      ['OAuthApplicationClient', 'application-client'],
      ['OAuthAuthorizationCode', 'authorization-code'],
      ['OAuthClient', 'client'],
      ['OAuthCredential', 'credential'],
      ['OAuthRefreshToken', 'refresh-token'],
      ['OAuthScope', 'scope'],
      ['OAuthSession', 'session'],
    ] as const;
    const SCHEMA = ['@config', 'drizzle', 'aurora-drizzle-schema.ts'] as const;
    const FIELD_SCHEMAS = ['@config', 'drizzle', 'aurora-field-schemas.ts'] as const;

    it('spreads the iam and o-auth schemas and relations into aurora-drizzle-schema.ts', async () => {
      await installIdentity(buildContext());

      const text = read(...SCHEMA);
      for (const spread of ['...iamSchema', '...iamRelations', '...oAuthSchema', '...oAuthRelations']) {
        expect(text, spread).to.include(spread);
      }

      expect(text).to.include("from '@app/iam/iam.relations.js'");
      expect(text).to.include("from '@app/o-auth/o-auth.relations.js'");
    });

    it('registers one field-schema entry per iam and o-auth aggregate, keyed by its aggregate name', async () => {
      await installIdentity(buildContext());

      const text = read(...FIELD_SCHEMAS);
      for (const [aggregate, module] of [...IAM_AGGREGATES, ...OAUTH_AGGREGATES]) {
        const bc = aggregate.startsWith('OAuth') ? 'o-auth' : 'iam';
        expect(text, aggregate).to.include(`${aggregate}: ${aggregate}FieldSchema`);
        expect(text, `${aggregate} import`).to.include(`@app/${bc}/${module}/domain/index.js`);
      }
    });

    it('duplicates no spread and no field-schema entry on a second run', async () => {
      await installIdentity(buildContext());
      const schema = read(...SCHEMA);
      const fieldSchemas = read(...FIELD_SCHEMAS);

      await installIdentity(buildContext());

      expect(read(...SCHEMA)).to.equal(schema);
      expect(read(...FIELD_SCHEMAS)).to.equal(fieldSchemas);
    });
  });

  describe('tools — post-install banner', () => {
    it('states that identity is required and must be installed first', async () => {
      const banner = (await installTools(buildContext())) as string;
      const squashed = banner.replaceAll(/[║╔╚═]/g, ' ').replaceAll(/\s+/g, ' ');

      expect(squashed).to.match(/requires the identity package/i);
      expect(squashed).to.include('catalyst add identity');
    });
  });

  describe('tools then identity', () => {
    it('converges on one wiring: the tools entries appear exactly once', async () => {
      await installTools(buildContext());
      await installIdentity(buildContext());

      expect(arrayTexts('providers').filter((t) => t === 'toolsKeyValueConfigBridge')).to.have.length(1);
      expect(arrayTexts('imports').filter((t) => t === 'ToolsModule')).to.have.length(1);
      expect(arrayTexts('exports').filter((t) => t === 'TOOLS_KEY_VALUE_CONFIG')).to.have.length(1);
      const barrel = read('@bridges', 'providers', 'index.ts');
      expect(barrel.match(/tools-key-value-config\.bridge/g) ?? []).to.have.length(1);
      expect(barrel).to.include('account-loader.bridge');
      expect(read('@config', 'drizzle', 'aurora-drizzle-schema.ts').match(/\.\.\.toolsSchema/g)).to
        .have.length(1);
    });
  });
});
