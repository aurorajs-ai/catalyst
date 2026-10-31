/**
 * Backend `dashboard` installer, end to end against a temp backend workspace on top of the wiring
 * `identity` leaves behind. What is pinned here is what only this installer decides: which
 * composition-root files it touches, with what, and what it tells the app owner.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installDashboard from '../../../src/generator/packages/installers/dashboard.js';

const APP_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
})
export class AppModule {}
`;

const AGGREGATION = `import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
};

const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
}));

export const auroraDrizzleRelations = {
};
`;

const FIELD_SCHEMAS = `import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
};
`;

const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('backend installer — dashboard', () => {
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

  function buildContext(): PackageInstallerContext {
    const project = new Project({
      compilerOptions: { allowJs: true, skipLibCheck: true },
      manipulationSettings: {
        indentationText: IndentationText.TwoSpaces,
        newLineKind: NewLineKind.LineFeed,
        quoteKind: QuoteKind.Single,
        usePrefixAndSuffixTextForRename: false,
        useTrailingCommas: false,
      },
      skipAddingFilesFromTsConfig: true,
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

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-dashboard-'));
    backendDir = join(root, 'backend');
    execCalls = [];
    write(APP_MODULE, 'app.module.ts');
    write(AGGREGATION, '@config', 'drizzle', 'aurora-drizzle-schema.ts');
    write(FIELD_SCHEMAS, '@config', 'drizzle', 'aurora-field-schemas.ts');
    fs.writeFileSync(join(backendDir, 'tsconfig.json'), '{}', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('declares DashboardModule in app.module.ts', async () => {
    await installDashboard(buildContext());

    const text = read('app.module.ts');
    expect(text).to.include("import { DashboardModule } from '@api/dashboard/dashboard.module.js'");
    expect(text).to.match(/imports: \[\s*DashboardModule\s*\]/);
  });

  it('registers the BC in both Drizzle aggregators, with its two aggregates', async () => {
    await installDashboard(buildContext());

    const aggregation = read('@config', 'drizzle', 'aurora-drizzle-schema.ts');
    expect(aggregation).to.match(/\.\.\.dashboardSchema\b/);
    expect(aggregation).to.match(/\.\.\.dashboardRelations\b/);
    expect(aggregation).to.include("from '@app/dashboard/dashboard.relations.js'");

    const registry = read('@config', 'drizzle', 'aurora-field-schemas.ts');
    const aggregates = [...registry.matchAll(/^\s*(Dashboard\w+):/gm)].map((m) => m[1]);
    expect(aggregates).to.have.members(['DashboardLayout', 'DashboardLayoutItem']);
    expect(registry).to.include(
      "import { DashboardLayoutFieldSchema } from '@app/dashboard/layout/domain/index.js'",
    );
    expect(registry).to.include(
      "import { DashboardLayoutItemFieldSchema } from '@app/dashboard/layout-item/domain/index.js'",
    );
  });

  it('declares the two relations to iam, as the YAML declares them', async () => {
    await installDashboard(buildContext());

    const text = squash(read('@config', 'drizzle', 'aurora-drizzle-schema.ts'));
    expect(text).to.include(
      'account: r.one.iamAccount({ from: r.dashboardLayout.accountId, to: r.iamAccount.id })',
    );
    expect(text).to.include('role: r.one.iamRole({ from: r.dashboardLayout.roleId, to: r.iamRole.id })');
    expect(text.match(/r\.(one|many)\./g)).to.have.length(2);
  });

  it('merges the cross-BC relations into auroraDrizzleRelations so they take effect', async () => {
    await installDashboard(buildContext());

    const text = squash(read('@config', 'drizzle', 'aurora-drizzle-schema.ts'));
    expect(text).to.include('...dashboardRelations.dashboardLayout.relations');
    expect(text).to.include('...crossBcRelations.dashboardLayout.relations');
  });

  it('leaves every touched file byte-identical on a second run', async () => {
    await installDashboard(buildContext());
    const files = [['app.module.ts'], ['@config', 'drizzle', 'aurora-drizzle-schema.ts'], ['@config', 'drizzle', 'aurora-field-schemas.ts']];
    const first = files.map((segments) => read(...segments));

    await installDashboard(buildContext());

    expect(files.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('formats the touched files, then regenerates the GraphQL typings last, never db:generate', async () => {
    await installDashboard(buildContext());

    expect(execCalls).to.have.length(2);
    expect(execCalls[0]).to.match(/^npx prettier --write /);
    for (const file of [
      'src/app.module.ts',
      'src/@config/drizzle/aurora-drizzle-schema.ts',
      'src/@config/drizzle/aurora-field-schemas.ts',
    ]) {
      expect(execCalls[0], file).to.include(file);
    }

    expect(execCalls[1]).to.equal('npx ts-node generate-typings');
    expect(execCalls.join('\n')).to.not.include('db:generate');
  });

  describe('banner', () => {
    it('states that identity is required and must be installed first', async () => {
      const banner = squash(await installDashboard(buildContext()));

      expect(banner).to.match(/requires the identity package/i);
      expect(banner).to.include('catalyst add identity');
    });

    it('lists the steps the app owner still has to do', async () => {
      const banner = squash(await installDashboard(buildContext()));

      expect(banner).to.include('pnpm db:generate --name dashboard');
      expect(banner).to.include('dashboard.layout.access');
      expect(banner).to.match(/does not assign permissions to roles/i);
    });
  });
});
