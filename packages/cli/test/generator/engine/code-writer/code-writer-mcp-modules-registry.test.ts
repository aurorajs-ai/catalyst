/**
 * MCP module entry registration: `registerModuleInProjectFieldSchemas` upserts the entry of a module
 * declaring `hasMcp: true` into `projectMcpModules` of the developer-owned `project.composition.ts`, and
 * removes it again when the flag is dropped.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../../src/generator/domain/model.js';

import { parsePackageManifests } from '../../../../src/generator/domain/package-manifest.js';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

interface Sandbox {
  cleanup: () => void;
  compositionPath: string;
  srcDir: string;
}

const COMPOSITION = `import type { FieldSchema } from '@aurorajs.dev/core-back';

export const projectFieldSchemas: Record<string, FieldSchema[]> = {};

export const projectMcpModules: Array<Record<string, string>> = [];
`;

function makeSandbox(composition = COMPOSITION): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-mcp-modules-'));
  const srcDir = path.join(root, 'src');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { module: 'ESNext', moduleResolution: 'NodeNext', target: 'ES2022' } }),
    'utf8',
  );
  const compositionPath = path.join(srcDir, 'project.composition.ts');
  fs.writeFileSync(compositionPath, composition, 'utf8');

  const originalCwd = process.cwd();
  process.chdir(root);

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(root, { force: true, recursive: true });
    },
    compositionPath,
    srcDir,
  };
}

function makeWriter(
  srcDir: string,
  packageOwnedBoundedContexts: ConstructorParameters<typeof CodeWriter>[0]['packageOwnedBoundedContexts'] = new Map(),
): CodeWriter {
  return new CodeWriter({
    aggregateName: 'FixtureItem',
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'fixture',
    hasI18n: false,
    moduleName: 'item',
    moduleNames: 'items',
    packageOwnedBoundedContexts,
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

function makeSchema(
  moduleName: string,
  moduleNames: string,
  aggregateName: string,
  hasMcp?: boolean,
): ModuleDefinitionSchema {
  return {
    aggregateName,
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'fixture',
    hasAuditing: false,
    hasCustomFields: false,
    hasMcp,
    hasOAuth: false,
    hasTenant: false,
    moduleName,
    moduleNames,
  };
}

const occurrences = (text: string, needle: string) => text.split(needle).length - 1;

describe('CodeWriter MCP module registration', () => {
  let sandbox: Sandbox;

  afterEach(() => {
    sandbox.cleanup();
  });

  it('upserts the entry of a flagged module with the import of its domain barrel', async () => {
    sandbox = makeSandbox();

    await makeWriter(sandbox.srcDir).registerModuleInProjectFieldSchemas(
      makeSchema('item', 'items', 'FixtureItem', true),
    );

    const text = fs.readFileSync(sandbox.compositionPath, 'utf8');
    expect(text).to.match(/export const projectMcpModules[^=]*=\s*\[\s*FixtureItemMcpModule,?\s*\]/);
    expect(text).to.contain(
      "import { FixtureItemFieldSchema, FixtureItemMcpModule } from '@app/fixture/item/domain/index.js'",
    );
    expect(text).to.contain('FixtureItem: FixtureItemFieldSchema');
  });

  it('is idempotent: a second run changes nothing', async () => {
    sandbox = makeSandbox();
    const writer = makeWriter(sandbox.srcDir);
    const schema = makeSchema('item', 'items', 'FixtureItem', true);

    await writer.registerModuleInProjectFieldSchemas(schema);
    const first = fs.readFileSync(sandbox.compositionPath, 'utf8');
    await writer.registerModuleInProjectFieldSchemas(schema);

    expect(fs.readFileSync(sandbox.compositionPath, 'utf8')).to.equal(first);
    expect(occurrences(first, 'FixtureItemMcpModule')).to.equal(2);
  });

  it('removes the entry and its import when the flag is dropped, keeping other modules', async () => {
    sandbox = makeSandbox();
    const writer = makeWriter(sandbox.srcDir);
    await writer.registerModuleInProjectFieldSchemas(makeSchema('item', 'items', 'FixtureItem', true));
    await writer.registerModuleInProjectFieldSchemas(makeSchema('other', 'others', 'FixtureOther', true));

    await writer.registerModuleInProjectFieldSchemas(makeSchema('item', 'items', 'FixtureItem', false));

    const text = fs.readFileSync(sandbox.compositionPath, 'utf8');
    expect(text).to.not.contain('FixtureItemMcpModule');
    expect(text).to.contain('FixtureOtherMcpModule');
    expect(text).to.contain('FixtureItem: FixtureItemFieldSchema');
  });

  it('registers no entry for a module without the flag', async () => {
    sandbox = makeSandbox();

    await makeWriter(sandbox.srcDir).registerModuleInProjectFieldSchemas(
      makeSchema('item', 'items', 'FixtureItem'),
    );

    expect(fs.readFileSync(sandbox.compositionPath, 'utf8')).to.not.contain('FixtureItemMcpModule');
  });

  it('registers nothing for a sibling module when only the parent is flagged', async () => {
    sandbox = makeSandbox();
    const writer = makeWriter(sandbox.srcDir);

    await writer.registerModuleInProjectFieldSchemas(makeSchema('item', 'items', 'FixtureItem', true));
    await writer.registerModuleInProjectFieldSchemas(makeSchema('child', 'children', 'FixtureChild'));

    const text = fs.readFileSync(sandbox.compositionPath, 'utf8');
    expect(text).to.contain('FixtureItemMcpModule');
    expect(text).to.not.contain('FixtureChildMcpModule');
  });

  it('leaves a composition without projectMcpModules untouched for an unflagged module', async () => {
    sandbox = makeSandbox(COMPOSITION.replace(/\nexport const projectMcpModules[^\n]*\n/, ''));
    const before = fs.readFileSync(sandbox.compositionPath, 'utf8');

    await makeWriter(sandbox.srcDir).registerModuleInProjectFieldSchemas(
      makeSchema('item', 'items', 'FixtureItem', false),
    );

    const after = fs.readFileSync(sandbox.compositionPath, 'utf8');
    expect(after).to.not.contain('projectMcpModules');
    expect(after).to.contain('FixtureItem: FixtureItemFieldSchema');
    expect(before).to.not.contain('projectMcpModules');
  });

  it('fails naming projectMcpModules when a flagged module meets a composition without the export', async () => {
    sandbox = makeSandbox(COMPOSITION.replace(/\nexport const projectMcpModules[^\n]*\n/, ''));
    let thrown: Error | undefined;

    try {
      await makeWriter(sandbox.srcDir).registerModuleInProjectFieldSchemas(
        makeSchema('item', 'items', 'FixtureItem', true),
      );
    } catch (error) {
      thrown = error as Error;
    }

    expect(thrown?.message).to.contain('projectMcpModules');
  });

  describe('module owned by a package', () => {
    const [fixturePackage] = parsePackageManifests([
      {
        content: {
          backend: { aggregates: { fixture: ['item'] }, paths: ['src/@app/fixture'] },
          kind: 'framework',
          label: 'fixture',
          name: 'fixture',
        },
        file: 'blueprint/packages/fixture.yaml',
      },
    ]);
    const owned = new Map([['fixture', fixturePackage]]);

    it('registers its MCP entry when flagged, while its field schema stays with the package', async () => {
      sandbox = makeSandbox();

      await makeWriter(sandbox.srcDir, owned).registerModuleInProjectFieldSchemas(
        makeSchema('item', 'items', 'FixtureItem', true),
      );

      const text = fs.readFileSync(sandbox.compositionPath, 'utf8');
      expect(text).to.match(/export const projectMcpModules[^=]*=\s*\[\s*FixtureItemMcpModule,?\s*\]/);
      expect(text).to.contain("import { FixtureItemMcpModule } from '@app/fixture/item/domain/index.js'");
      expect(text).to.not.contain('FixtureItemFieldSchema');
    });

    it('removes the entry and its import when the flag goes away', async () => {
      sandbox = makeSandbox();
      const writer = makeWriter(sandbox.srcDir, owned);
      await writer.registerModuleInProjectFieldSchemas(makeSchema('item', 'items', 'FixtureItem', true));

      await writer.registerModuleInProjectFieldSchemas(makeSchema('item', 'items', 'FixtureItem', false));

      const text = fs.readFileSync(sandbox.compositionPath, 'utf8');
      expect(text).to.not.contain('FixtureItemMcpModule');
      expect(text).to.not.contain('@app/fixture/item');
    });

    it('writes nothing for an unflagged module', async () => {
      sandbox = makeSandbox();

      await makeWriter(sandbox.srcDir, owned).registerModuleInProjectFieldSchemas(
        makeSchema('item', 'items', 'FixtureItem'),
      );

      expect(fs.readFileSync(sandbox.compositionPath, 'utf8')).to.equal(COMPOSITION);
    });
  });
});
