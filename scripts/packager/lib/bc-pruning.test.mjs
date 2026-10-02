/**
 * Behavior contract of `./bc-pruning.mjs`: the application template ships no bounded context, and
 * what that means is derived from the real tree (`backend/src/@app/`) and the real imports — never
 * from a list of bounded-context names. Every test runs the REAL helper.
 *
 * Runner: `node --test scripts/packager/lib/bc-pruning.test.mjs` (or `pnpm test:packager`).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import fg from 'fast-glob';
import { Project, ts } from 'ts-morph';
import {
  applicationCopyExclusions,
  createSpecifierResolver,
  dropSpecsOfExcludedSubtrees,
  isBarrel,
  listBoundedContexts,
  listDistributedBoundedContexts,
  pruneCompositionFile,
  pruneCrossBcRelations,
  prunePackageOfUndistributedBoundedContexts,
} from './bc-pruning.mjs';

const ALIASES = [
  { prefix: '@api', target: 'src/@api' },
  { prefix: '@app', target: 'src/@app' },
  { prefix: '@aurora', target: 'src/@aurora' },
  { prefix: '@bridges', target: 'src/@bridges' },
];

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'bc-pruning-'));
}

function writeTree(root, files) {
  for (const [relative, content] of Object.entries(files)) {
    const absolute = path.join(root, relative);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, content);
  }
}

// ── R1: the copy exclusions come from the directories of @app ───────────────────────────────────

describe('listBoundedContexts / applicationCopyExclusions (R1)', () => {
  it('lists the directories of @app and nothing else', () => {
    const tmp = makeTmpDir();
    writeTree(tmp, { 'iam/x.ts': '', 'new-bc/x.ts': '', '.gitkeep': '' });
    assert.deepEqual(listBoundedContexts(tmp), ['iam', 'new-bc']);
  });

  it('always excludes @app, @api and the providers barrel, even with no bounded context', () => {
    const exclusions = applicationCopyExclusions([]);
    for (const required of ['!src/@app/**', '!src/@api/**', '!src/@bridges/providers/**']) {
      assert.ok(exclusions.includes(required), `${required} must always be excluded`);
    }
  });

  it('leaves a bounded context added later out of @bridges and @config without editing anything', async () => {
    const tmp = makeTmpDir();
    writeTree(tmp, {
      'src/@app/brand-new/x.ts': '',
      'src/@bridges/brand-new/x.ts': '',
      'src/@bridges/bridges.module.ts': '',
      'src/@bridges/providers/index.ts': '',
      'src/@config/brand-new/x.ts': '',
      'src/@config/drizzle/x.ts': '',
      'src/@api/brand-new/x.ts': '',
    });
    const boundedContexts = listBoundedContexts(path.join(tmp, 'src/@app'));
    const copied = await fg(['**/*', ...applicationCopyExclusions(boundedContexts)], { cwd: tmp });
    assert.deepEqual(copied.sort(), ['src/@bridges/bridges.module.ts', 'src/@config/drizzle/x.ts']);
  });
});

// ── R2: composition files ───────────────────────────────────────────────────────────────────────

/**
 * Prune `code` as if it were `src/<file>` of a project whose tree holds `existing` (project-root
 * relative paths). `extra` are more source files the type checker may need.
 */
function prune(code, { existing = [], file = 'src/composition.ts', extra = {}, alsoPrune = [], pruneOrphanExports = false } = {}) {
  const project = new Project({
    useInMemoryFileSystem: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      experimentalDecorators: true,
    },
  });
  for (const [name, content] of Object.entries(extra)) project.createSourceFile(`/proj/${name}`, content);
  const sourceFile = project.createSourceFile(`/proj/${file}`, code);
  const resolver = createSpecifierResolver({
    aliases: ALIASES,
    fileExists: (candidate) => existing.includes(candidate),
  });
  const pruned = pruneCompositionFile(sourceFile, { rootDir: '/proj', resolver, alsoPrune, pruneOrphanExports });
  return { sourceFile, text: sourceFile.getFullText(), pruned };
}

describe('pruneCompositionFile (R2)', () => {
  it('prunes the unresolvable import and every decorator element that uses it, and keeps what resolves', () => {
    const { text } = prune(
      [
        "import { Module } from '@nestjs/common';",
        "import { KeptModule } from '@aurora/kept.module.js';",
        "import { GoneModule } from '@api/gone/gone.module.js';",
        '@Module({ imports: [KeptModule, GoneModule], providers: [], exports: [GoneModule, KeptModule] })',
        'export class AppModule {}',
        '',
      ].join('\n'),
      { existing: ['src/@aurora/kept.module.ts'] },
    );
    assert.ok(!text.includes('GoneModule'), 'every trace of the pruned name must go');
    assert.ok(text.includes("from '@nestjs/common'"), 'a bare specifier stays');
    assert.ok(text.includes("import { KeptModule } from '@aurora/kept.module.js'"), 'a resolving import stays');
    assert.match(text, /imports: \[KeptModule\]/);
    assert.match(text, /exports: \[KeptModule\]/);
  });

  it('prunes spreads and properties of a top-level object, including a nested use', () => {
    const { text } = prune(
      [
        "import { keptSchema } from './kept.js';",
        "import { goneSchema, goneThing } from '@app/gone/gone.js';",
        'export const schema = {',
        '  ...keptSchema,',
        '  ...goneSchema,',
        '  prop: goneThing,',
        '  nested: { inner: 1, ...goneSchema.table },',
        '  other: 1,',
        '};',
        '',
      ].join('\n'),
      { existing: ['src/kept.ts'] },
    );
    assert.ok(!text.includes('gone'), `a trace of the pruned names is left:\n${text}`);
    assert.ok(text.includes('...keptSchema'));
    assert.ok(text.includes('other: 1'));
  });

  it('prunes an array element of a top-level array', () => {
    const { text } = prune(
      [
        "import { GoneItem } from '@app/gone/gone.js';",
        'export const items = [GoneItem, 1, 2];',
        '',
      ].join('\n'),
    );
    assert.match(text, /export const items = \[1, 2\];/);
  });

  it('prunes an identifier that is neither declared nor imported', () => {
    const { text, pruned } = prune(
      [
        "import { Module } from '@nestjs/common';",
        'const declared = { provide: 1 };',
        '@Module({ providers: [declared, ghostBridge] })',
        'export class AppModule {}',
        '',
      ].join('\n'),
    );
    assert.ok(!text.includes('ghostBridge'));
    assert.match(text, /providers: \[declared\]/);
    assert.ok(pruned.includes('ghostBridge'));
  });

  it('prunes a re-export whose module does not resolve and keeps the rest of the barrel', () => {
    const { text } = prune(
      ["export * from './kept.js';", "export * from '@api/gone/index.js';", ''].join('\n'),
      { existing: ['src/kept.ts'], file: 'src/index.ts' },
    );
    assert.match(text, /export \* from '\.\/kept\.js';/);
    assert.ok(!text.includes('gone'));
  });

  it('keeps the declaration of an aggregator whose every entry was pruned', () => {
    const { text } = prune(
      [
        "import { goneSchema } from '@app/gone/gone.js';",
        'export const auroraSchema = { ...goneSchema };',
        '',
      ].join('\n'),
    );
    assert.match(text, /export const auroraSchema = \{\s*\};/);
  });

  it('throws, naming the file and the identifier, when a pruned name is used as a type', () => {
    assert.throws(
      () =>
        prune(
          ["import { GoneType } from '@app/gone/gone.js';", 'export function f(a: GoneType) { return a; }', ''].join('\n'),
        ),
      /GoneType.*composition\.ts|composition\.ts.*GoneType/s,
    );
  });

  it('throws when a pruned name is a call argument outside a composition member', () => {
    assert.throws(
      () =>
        prune(
          ["import { goneThing } from '@app/gone/gone.js';", 'export const x = register(goneThing);', ''].join('\n'),
        ),
      /goneThing.*composition\.ts|composition\.ts.*goneThing/s,
    );
  });

  it('throws when a pruned name is used inside a function body', () => {
    assert.throws(
      () =>
        prune(
          ["import { goneThing } from '@app/gone/gone.js';", 'export function f() { return goneThing; }', ''].join('\n'),
        ),
      /goneThing.*composition\.ts|composition\.ts.*goneThing/s,
    );
  });
});

describe('isBarrel', () => {
  const sourceFileAt = (name, code) =>
    new Project({ useInMemoryFileSystem: true }).createSourceFile(`/proj/src/${name}`, code);

  it('accepts an index.ts made only of re-exports', () => {
    assert.equal(isBarrel(sourceFileAt('index.ts', "export * from './a.js';\nexport { b } from './b.js';\n")), true);
  });

  it('rejects an index.ts that declares something, and a re-export file not called index.ts', () => {
    assert.equal(isBarrel(sourceFileAt('index.ts', "export * from './a.js';\nexport const x = 1;\n")), false);
    assert.equal(isBarrel(sourceFileAt('other.ts', "export * from './a.js';\n")), false);
  });
});

// ── R3: cross-BC relation entries follow the pruned schema ──────────────────────────────────────

const RELATIONS_SOURCE = [
  'declare function defineRelationsPart(schema: object, build: (r: any) => object): any;',
  'const aSchema = { aTable: 1, bTable: 2 };',
  'const goneSchema = {};',
  'export const auroraSchema = { ...aSchema };',
  'const crossBcRelations = defineRelationsPart(auroraSchema, (r) => ({',
  '  aTable: { b: r.one.bTable({ from: r.aTable.bId, to: r.bTable.id }) },',
  '  goneTable: { x: r.one.aTable({ from: r.goneTable.id, to: r.aTable.id }) },',
  '  bTable: { g: r.one.goneTable({ from: r.bTable.gId, to: r.goneTable.id }) },',
  '}));',
  '',
].join('\n');

function relationsFile(code) {
  const project = new Project({ useInMemoryFileSystem: true });
  return project.createSourceFile('/proj/src/relations.ts', code);
}

describe('pruneCrossBcRelations (R3)', () => {
  it('removes the entries that name a table no surviving schema spread provides, and only those', () => {
    const sourceFile = relationsFile(RELATIONS_SOURCE);
    pruneCrossBcRelations(sourceFile, { schemaVariable: 'auroraSchema' });
    const text = sourceFile.getFullText();
    assert.ok(text.includes('aTable: { b: r.one.bTable'), 'an entry over surviving tables stays');
    assert.ok(!text.includes('goneTable: {'), 'an entry keyed by a missing table goes');
    assert.ok(!text.includes('bTable: { g:'), 'an entry that points at a missing table goes');
  });

  it('keeps the declaration when every entry goes', () => {
    const sourceFile = relationsFile(RELATIONS_SOURCE.replace('{ ...aSchema }', '{ ...goneSchema }'));
    pruneCrossBcRelations(sourceFile, { schemaVariable: 'auroraSchema' });
    const text = sourceFile.getFullText();
    assert.match(text, /const crossBcRelations = defineRelationsPart\(auroraSchema, \(r\) => \(\{\s*\}\)\);/);
  });
});

// ── specs of code that does not ship ────────────────────────────────────────────────────────────

describe('dropSpecsOfExcludedSubtrees', () => {
  it('drops a spec that imports from a subtree the copy leaves out, and only that spec', () => {
    const tmp = makeTmpDir();
    writeTree(tmp, {
      'src/imports-app.spec.ts': "import { x } from '@app/iam/x.js';\n",
      'src/imports-bc-bridge.spec.ts': "import { x } from '@bridges/new-bc/x.js';\n",
      'src/imports-local.spec.ts': "import { x } from './local.js';\n",
      'src/imports-kept-bridge.spec.ts': "import { x } from '@bridges/kept/x.js';\n",
      'src/not-a-spec.ts': "import { x } from '@app/iam/x.js';\n",
    });
    const dropped = dropSpecsOfExcludedSubtrees({
      rootDir: tmp,
      boundedContexts: ['iam', 'new-bc'],
      aliases: [...ALIASES],
    });
    assert.deepEqual(dropped.sort(), ['src/imports-app.spec.ts', 'src/imports-bc-bridge.spec.ts']);
    assert.ok(fs.existsSync(path.join(tmp, 'src/imports-local.spec.ts')));
    assert.ok(fs.existsSync(path.join(tmp, 'src/imports-kept-bridge.spec.ts')));
    assert.ok(fs.existsSync(path.join(tmp, 'src/not-a-spec.ts')), 'only specs are dropped');
    assert.ok(!fs.existsSync(path.join(tmp, 'src/imports-app.spec.ts')));
  });
});

// ── D4: a package ships no adapter for a bounded context the CLI does not distribute ────────────

describe('pruneCompositionFile with names to prune', () => {
  it('removes the named import specifier and the members that use it, and keeps its siblings', () => {
    const { text } = prune(
      [
        "import { Module } from '@nestjs/common';",
        "import { LoaderAdapter, OperatorAdapter } from '@bridges/iam/adapters/index.js';",
        '@Module({ providers: [LoaderAdapter, OperatorAdapter], exports: [OperatorAdapter, LoaderAdapter] })',
        'export class IamModule {}',
        '',
      ].join('\n'),
      { existing: ['src/@bridges/iam/adapters/index.ts'], alsoPrune: ['OperatorAdapter'] },
    );
    assert.ok(!text.includes('OperatorAdapter'));
    assert.match(text, /import \{ LoaderAdapter \} from '@bridges\/iam\/adapters\/index\.js';/);
    assert.match(text, /providers: \[LoaderAdapter\]/);
    assert.match(text, /exports: \[LoaderAdapter\]/);
  });

  it('removes an import declaration whose every name is pruned', () => {
    const { text } = prune(
      [
        "import { OperatorAdapter } from '@bridges/iam/adapters/index.js';",
        'export const adapters = [OperatorAdapter];',
        '',
      ].join('\n'),
      { existing: ['src/@bridges/iam/adapters/index.ts'], alsoPrune: ['OperatorAdapter'] },
    );
    assert.ok(!text.includes('import'));
    assert.match(text, /export const adapters = \[\];/);
  });
});

describe('listDistributedBoundedContexts', () => {
  it('is the bounded contexts that own a publisher, discovered by glob', () => {
    const tmp = makeTmpDir();
    writeTree(tmp, {
      'iam.mjs': '',
      'application.mjs': '',
      'tools.mjs': '',
      'tools.test.mjs': '',
      'production-planning.test.mjs': '',
    });
    assert.deepEqual(
      listDistributedBoundedContexts({
        publishersDir: tmp,
        boundedContexts: ['iam', 'production-planning', 'tools'],
      }),
      ['iam', 'tools'],
    );
  });
});

describe('prunePackageOfUndistributedBoundedContexts', () => {
  const packageTree = {
    'src/@api/iam/iam.module.ts': [
      "import { Module } from '@nestjs/common';",
      "import { SharedModule } from '@aurora/shared.module.js';",
      "import { LoaderAdapter, OperatorAdapter } from '@bridges/iam/account/adapters/index.js';",
      '@Module({ imports: [SharedModule], providers: [LoaderAdapter, OperatorAdapter], exports: [LoaderAdapter, OperatorAdapter] })',
      'export class IamModule {}',
      '',
    ].join('\n'),
    'src/@bridges/iam/account/adapters/index.ts':
      "export * from './loader.adapter.js';\nexport * from './operator.adapter.js';\n",
    'src/@bridges/iam/account/adapters/loader.adapter.ts': 'export class LoaderAdapter {}\n',
    'src/@bridges/iam/account/adapters/operator.adapter.ts': [
      "import type { Port } from '@bridges/production-planning/operator-account/ports/index.js';",
      'export class OperatorAdapter { port?: Port; }',
      '',
    ].join('\n'),
    'src/@bridges/iam/account/adapters/operator.adapter.spec.ts':
      "import { OperatorAdapter } from './operator.adapter.js';\nvoid OperatorAdapter;\n",
  };
  const options = (rootDir) => ({
    rootDir,
    boundedContexts: ['iam', 'production-planning'],
    distributed: ['iam'],
    aliases: ALIASES,
    compositionFiles: ['src/@api/iam/iam.module.ts'],
  });

  it('drops the file that imports an undistributed bounded context, its spec, and their names from composition files and barrels', () => {
    const tmp = makeTmpDir();
    writeTree(tmp, packageTree);

    const dropped = prunePackageOfUndistributedBoundedContexts(options(tmp));

    assert.deepEqual(dropped, [
      'src/@bridges/iam/account/adapters/operator.adapter.spec.ts',
      'src/@bridges/iam/account/adapters/operator.adapter.ts',
    ]);
    const read = (relative) => fs.readFileSync(path.join(tmp, relative), 'utf8');
    assert.ok(fs.existsSync(path.join(tmp, 'src/@bridges/iam/account/adapters/loader.adapter.ts')));
    assert.ok(!fs.existsSync(path.join(tmp, 'src/@bridges/iam/account/adapters/operator.adapter.ts')));
    assert.equal(read('src/@bridges/iam/account/adapters/index.ts').trim(), "export * from './loader.adapter.js';");
    const moduleText = read('src/@api/iam/iam.module.ts');
    assert.ok(!moduleText.includes('OperatorAdapter'));
    assert.match(moduleText, /providers: \[LoaderAdapter\]/);
    assert.match(moduleText, /exports: \[LoaderAdapter\]/);
    // `@aurora/*` is not in the package tree (it lives in the application): that is not "unresolved".
    assert.match(moduleText, /imports: \[SharedModule\]/);
  });

  it('touches nothing when no file imports an undistributed bounded context', () => {
    const tmp = makeTmpDir();
    writeTree(tmp, {
      'src/@api/iam/iam.module.ts': [
        "import { LoaderAdapter } from '@bridges/iam/account/adapters/index.js';",
        'export const adapters = [LoaderAdapter];',
        '',
      ].join('\n'),
      'src/@bridges/iam/account/adapters/index.ts': "export * from './loader.adapter.js';\n",
      'src/@bridges/iam/account/adapters/loader.adapter.ts': 'export class LoaderAdapter {}\n',
    });
    const before = fs.readFileSync(path.join(tmp, 'src/@api/iam/iam.module.ts'), 'utf8');
    assert.deepEqual(prunePackageOfUndistributedBoundedContexts(options(tmp)), []);
    assert.equal(fs.readFileSync(path.join(tmp, 'src/@api/iam/iam.module.ts'), 'utf8'), before);
  });
});

// ── exports of a module follow its surviving providers ──────────────────────────────────────────

describe('pruneCompositionFile with pruneOrphanExports', () => {
  const ORPHAN_SOURCE = [
    "import { Module } from '@nestjs/common';",
    "import { KeptModule } from '@aurora/kept.module.js';",
    "import { TOKEN_A, TOKEN_B, TOKEN_C, TOKEN_D } from '@aurora/tokens.js';",
    "import { goneBridge } from '@api/gone/gone.bridge.js';",
    'const keptBridge = { provide: TOKEN_A, useExisting: KeptModule };',
    '@Module({',
    '  imports: [KeptModule],',
    '  providers: [keptBridge, goneBridge, { provide: TOKEN_B, useValue: 1 }, ClassProvider],',
    '  exports: [TOKEN_A, TOKEN_B, TOKEN_C, KeptModule, ClassProvider, TOKEN_D],',
    '})',
    'export class BridgesModule {}',
    'class ClassProvider {}',
    '',
  ].join('\n');
  const existing = ['src/@aurora/kept.module.ts', 'src/@aurora/tokens.ts'];

  it('keeps an export only when a surviving provider declares it or it is an imported module', () => {
    const { text } = prune(ORPHAN_SOURCE, { existing, pruneOrphanExports: true });
    // TOKEN_A via a const bridge, TOKEN_B via a provider object, ClassProvider as a class provider,
    // KeptModule as an import survive; TOKEN_C and TOKEN_D have no provider.
    assert.match(text, /exports: \[TOKEN_A, TOKEN_B, KeptModule, ClassProvider\]/);
  });

  it('removes the import specifiers the pruned exports leave unused, and keeps the used ones', () => {
    const { text } = prune(ORPHAN_SOURCE, { existing, pruneOrphanExports: true });
    assert.match(text, /import \{ TOKEN_A, TOKEN_B \} from '@aurora\/tokens\.js';/);
    assert.ok(!text.includes('TOKEN_C') && !text.includes('TOKEN_D'));
  });

  it('removes the whole import when every name it brought is unused', () => {
    const { text } = prune(
      [
        "import { Module } from '@nestjs/common';",
        "import { TOKEN_C } from '@aurora/tokens.js';",
        '@Module({ exports: [TOKEN_C] })',
        'export class BridgesModule {}',
        '',
      ].join('\n'),
      { existing, pruneOrphanExports: true },
    );
    assert.ok(!text.includes('tokens.js'));
    assert.match(text, /exports: \[\]/);
  });

  it('keeps the export of a token whose const bridge is imported from another file', () => {
    const { text } = prune(
      [
        "import { Module } from '@nestjs/common';",
        "import { TOKEN_A, TOKEN_C } from '@aurora/tokens.js';",
        "import { importedBridge } from './bridges.js';",
        '@Module({ providers: [importedBridge], exports: [TOKEN_A, TOKEN_C] })',
        'export class BridgesModule {}',
        '',
      ].join('\n'),
      {
        existing: [...existing, 'src/bridges.ts'],
        extra: {
          'src/bridges.ts':
            "import { TOKEN_A } from '@aurora/tokens.js';\nexport const importedBridge = { provide: TOKEN_A, useValue: 1 };\n",
        },
        pruneOrphanExports: true,
      },
    );
    assert.match(text, /exports: \[TOKEN_A\]/);
  });

  it('leaves orphan exports alone when the option is off', () => {
    const { text } = prune(ORPHAN_SOURCE, { existing });
    assert.ok(text.includes('TOKEN_C'));
  });
});
