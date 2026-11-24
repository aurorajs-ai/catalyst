/**
 * `CodeWriter.appendCreateGuidedAction` seeds one `create` guided action per frontend module in the
 * bounded context catalog `blueprint/<bc>/actions.yaml`. It appends and never rewrites: an entry that
 * already covers the module (by id or by route) or a hand edit stays byte-identical.
 */
import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parse } from 'yaml';

import type { DetailMode } from '../../../../src/generator/domain/model.js';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

interface Sandbox {
  cleanup: () => void;
  blueprintRoot: string;
  originalCwd: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-actions-'));
  const srcDir = path.join(root, 'src');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { module: 'ESNext', moduleResolution: 'NodeNext', target: 'ES2022' } }),
    'utf8',
  );

  const originalCwd = process.cwd();
  process.chdir(root);

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(root, { force: true, recursive: true });
    },
    blueprintRoot: path.join(root, 'blueprint'),
    originalCwd,
    srcDir,
  };
}

interface WriterOptions {
  detailMode?: DetailMode;
  excludedOperations?: ConstructorParameters<typeof CodeWriter>[0]['excludedOperations'];
  moduleName?: string;
}

function makeCodeWriter(srcDir: string, options: WriterOptions = {}): CodeWriter {
  return new CodeWriter({
    aggregateName: 'Order',
    apiDirectory: 'app/@api',
    appDirectory: 'app/@app',
    boundedContextName: 'alpha',
    detailMode: options.detailMode,
    excludedOperations: options.excludedOperations,
    hasI18n: false,
    moduleName: options.moduleName ?? 'order',
    moduleNames: 'orders',
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

describe('CodeWriter.appendCreateGuidedAction', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  const catalogPath = (bc = 'alpha'): string => path.join(sandbox.blueprintRoot, bc, 'actions.yaml');

  function makeManual(languages: string[] = ['es', 'en'], bc = 'alpha'): void {
    for (const lang of languages) {
      fs.mkdirSync(path.join(sandbox.blueprintRoot, bc, 'manual', lang), { recursive: true });
    }
  }

  function writeCatalog(content: string): void {
    fs.mkdirSync(path.dirname(catalogPath()), { recursive: true });
    fs.writeFileSync(catalogPath(), content, 'utf8');
  }

  const readEntries = (): Record<string, unknown>[] =>
    parse(fs.readFileSync(catalogPath(), 'utf8')) as Record<string, unknown>[];

  it('appends the creation action of a view-mode module with the general form tour and one label per language', async () => {
    makeManual();
    writeCatalog('- id: create-other\n  route: /alpha/other\n  kind: create\n  label: { es: Otro, en: Other }\n');

    await makeCodeWriter(sandbox.srcDir).appendCreateGuidedAction(sandbox.blueprintRoot);

    const entries = readEntries();
    expect(entries).to.have.lengthOf(2);
    expect(entries[1]).to.deep.equal({
      id: 'create-order',
      kind: 'create',
      label: { en: 'Create order', es: 'Crear order' },
      route: '/alpha/order',
      tourId: 'general.form',
    });
  });

  it('omits the tour of a dialog-mode module', async () => {
    makeManual();

    await makeCodeWriter(sandbox.srcDir, { detailMode: 'dialog' }).appendCreateGuidedAction(sandbox.blueprintRoot);

    const [entry] = readEntries();
    expect(entry.id).to.equal('create-order');
    expect(entry).to.not.have.property('tourId');
  });

  it('uses the kebab-case module name in the id and the route, as the navigation tree does', async () => {
    makeManual();

    await makeCodeWriter(sandbox.srcDir, { moduleName: 'production-order-header' }).appendCreateGuidedAction(
      sandbox.blueprintRoot,
    );

    const [entry] = readEntries();
    expect(entry.id).to.equal('create-production-order-header');
    expect(entry.route).to.equal('/alpha/production-order-header');
  });

  it('writes the Spanish verb for es and the English one for en and any other language', async () => {
    makeManual(['es', 'en', 'fr']);

    await makeCodeWriter(sandbox.srcDir).appendCreateGuidedAction(sandbox.blueprintRoot);

    const [entry] = readEntries();
    expect(entry.label).to.deep.equal({ en: 'Create order', es: 'Crear order', fr: 'Create order' });
  });

  it('ignores the media folder when listing the manual languages', async () => {
    makeManual(['es']);
    fs.mkdirSync(path.join(sandbox.blueprintRoot, 'alpha', 'manual', 'media'), { recursive: true });

    await makeCodeWriter(sandbox.srcDir).appendCreateGuidedAction(sandbox.blueprintRoot);

    const [entry] = readEntries();
    expect(entry.label).to.deep.equal({ es: 'Crear order' });
  });

  it('creates the catalog when it is missing', async () => {
    makeManual();

    await makeCodeWriter(sandbox.srcDir).appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(fs.existsSync(catalogPath())).to.equal(true);
    expect(readEntries()).to.have.lengthOf(1);
  });

  it('leaves a catalog that already has the entry byte-identical and writes nothing', async () => {
    makeManual();
    const original =
      '# hand notes\n- id: create-order\n  route: /alpha/order\n  kind: create\n  label: { es: Crear un pedido, en: Create an order }\n';
    writeCatalog(original);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(fs.readFileSync(catalogPath(), 'utf8')).to.equal(original);
    expect(writer.getPatchedFilePaths()).to.deep.equal([]);
  });

  it('does not append when a create entry for the route exists under another id', async () => {
    makeManual();
    const original =
      '- id: create-campaign\n  route: /alpha/order\n  kind: create\n  label: { es: Crear campaña, en: Create campaign }\n';
    writeCatalog(original);

    await makeCodeWriter(sandbox.srcDir).appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(fs.readFileSync(catalogPath(), 'utf8')).to.equal(original);
  });

  it('still appends when only an open entry covers the route', async () => {
    makeManual();
    writeCatalog('- id: open-orders\n  route: /alpha/order\n  kind: open\n  label: { es: Abrir, en: Open }\n');

    await makeCodeWriter(sandbox.srcDir).appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(readEntries().map((entry) => entry.id)).to.deep.equal(['open-orders', 'create-order']);
  });

  it('does not append when an entry already uses the id, even for another route', async () => {
    makeManual();
    const original = '- id: create-order\n  route: /alpha/elsewhere\n  kind: create\n  label: { es: X, en: X }\n';
    writeCatalog(original);

    await makeCodeWriter(sandbox.srcDir).appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(fs.readFileSync(catalogPath(), 'utf8')).to.equal(original);
  });

  it('keeps the comments, blank lines and flow mappings of the existing file', async () => {
    makeManual();
    const original =
      '# Guided actions of alpha\n\n- id: create-other\n  route: /alpha/other\n  kind: create\n  # polished by hand\n  label: { es: Otro, en: Other }\n';
    writeCatalog(original);

    await makeCodeWriter(sandbox.srcDir).appendCreateGuidedAction(sandbox.blueprintRoot);

    const written = fs.readFileSync(catalogPath(), 'utf8');
    expect(written.startsWith(original)).to.equal(true);
    expect(written).to.include('label: { en: Create order, es: Crear order }');
  });

  it('writes nothing when the module excludes create from every layer', async () => {
    makeManual();

    await makeCodeWriter(sandbox.srcDir, { excludedOperations: ['create'] }).appendCreateGuidedAction(
      sandbox.blueprintRoot,
    );

    expect(fs.existsSync(catalogPath())).to.equal(false);
  });

  it('writes nothing when the module excludes create from the ui layer', async () => {
    makeManual();

    await makeCodeWriter(sandbox.srcDir, {
      excludedOperations: [{ layers: ['ui'], operation: 'create' }],
    }).appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(fs.existsSync(catalogPath())).to.equal(false);
  });

  it('appends when create is excluded only from the rest layer', async () => {
    makeManual();

    await makeCodeWriter(sandbox.srcDir, {
      excludedOperations: [{ layers: ['rest'], operation: 'create' }],
    }).appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(readEntries()).to.have.lengthOf(1);
  });

  it('creates no catalog for a bounded context without a manual language directory', async () => {
    fs.mkdirSync(path.join(sandbox.blueprintRoot, 'alpha', 'manual', 'media'), { recursive: true });

    await makeCodeWriter(sandbox.srcDir).appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(fs.existsSync(catalogPath())).to.equal(false);
  });

  it('leaves a catalog marked with the ignored-file marker byte-identical and reports the skip', async () => {
    makeManual();
    const original =
      '# ignored file\n- id: create-other\n  route: /alpha/other\n  kind: create\n  label: { es: X, en: X }\n';
    writeCatalog(original);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(fs.readFileSync(catalogPath(), 'utf8')).to.equal(original);
    expect(writer.getIgnoredFilePaths()).to.deep.equal([catalogPath()]);
    expect(writer.getPatchedFilePaths()).to.deep.equal([]);
  });

  it('records the append as an in-place mutation and a second run writes nothing', async () => {
    makeManual();
    const first = makeCodeWriter(sandbox.srcDir);

    await first.appendCreateGuidedAction(sandbox.blueprintRoot);
    const afterFirst = fs.readFileSync(catalogPath(), 'utf8');
    const second = makeCodeWriter(sandbox.srcDir);
    await second.appendCreateGuidedAction(sandbox.blueprintRoot);

    expect(first.getPatchedFilePaths()).to.deep.equal([catalogPath()]);
    expect(second.getPatchedFilePaths()).to.deep.equal([]);
    expect(fs.readFileSync(catalogPath(), 'utf8')).to.equal(afterFirst);
  });
});
