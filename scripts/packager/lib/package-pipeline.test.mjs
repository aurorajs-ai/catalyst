import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
  findBoundedContextCollisions,
  findForeignBoundedContextPaths,
  loadManifests,
  publishPackage,
} from './package-pipeline.mjs';

function write(root, file, content = file) {
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

/**
 * Fixture monorepo with two bounded contexts (`alpha`, `beta`). The tree holds an undeclared file
 * (`alpha/extra.ts`) and a shared-zone file so the tests can tell declared from undeclared.
 */
function makeRepo(manifestYaml, name = 'alpha') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'package-pipeline-'));
  for (const file of [
    'backend/src/@api/alpha/alpha.ts',
    'backend/src/@app/alpha/alpha.ts',
    'backend/src/@app/alpha/extra.ts',
    'backend/src/@app/beta/beta.ts',
    'backend/src/@bridges/beta/beta.bridge.ts',
    'backend/src/@bridges/providers/alpha.bridge.ts',
    'backend/src/@config/alpha/alpha.config.ts',
    'backend/src/assets/alpha.txt',
    'backend/src/database/migrations/0001_alpha.sql',
    'backend/src/database/procedures/alpha_proc/index.sql',
    'frontend/src/app/domains/admin/apps/alpha/alpha.ts',
    'frontend/src/app/domains/admin/apps/beta/beta.ts',
    'frontend/public/i18n/alpha/en.json',
    'frontend/public/i18n/beta/en.json',
  ]) {
    write(root, file);
  }
  write(root, `blueprint/packages/${name}.yaml`, manifestYaml);
  return root;
}

const VALID = `name: alpha
label: Alpha
kind: framework
backend:
  paths:
    - src/@api/alpha
    - src/@app/alpha/alpha.ts
    - src/@bridges/providers/alpha.bridge.ts
    - src/@config/alpha
    - src/assets/alpha.txt
    - src/database/migrations/0001_alpha.sql
    - src/database/procedures/alpha_proc
frontend:
  paths:
    - src/app/domains/admin/apps/alpha
    - public/i18n/alpha
`;

const templates = (root, half, ...rest) =>
  path.join(root, 'packages/cli/src/templates', half, 'packages', 'alpha', ...rest);

async function publish(root, name = 'alpha') {
  const log = console.log;
  console.log = () => {};
  try {
    await publishPackage({ name, root });
  } finally {
    console.log = log;
  }
}

const SOLUTION = VALID.replace(
  'kind: framework\n',
  'kind: framework-solution\nrepository: https://example.com/org/alpha.repo\n',
);

describe('publishPackage of a framework-solution', () => {
  async function publishSolution(root, solutionRoot) {
    const log = console.log;
    console.log = () => {};
    try {
      await publishPackage({ name: 'alpha', root, ...(solutionRoot ? { solutionRoot } : {}) });
    } finally {
      console.log = log;
    }
  }

  function makeSolutionRepo() {
    const root = makeRepo(SOLUTION);
    for (const lang of ['en', 'es']) write(root, `frontend/public/i18n/navigation/${lang}.json`, '{}');
    write(root, 'blueprint/alpha/CONTEXT.md', '# alpha context\n');
    write(root, 'blueprint/alpha/business-rules/BR-ALPHA-001.md', '# rule\n');
    write(root, 'blueprint/alpha/alpha.module.yaml', 'module: alpha\n# ñ\n');
    return root;
  }

  it('refuses without solutionRoot, naming the manifest, and writes nothing under the templates root', async () => {
    const root = makeSolutionRepo();

    await assert.rejects(
      publishSolution(root),
      (error) => error.message.includes('blueprint/packages/alpha.yaml') && error.message.includes('solutionRoot'),
    );
    assert.equal(fs.existsSync(path.join(root, 'packages')), false);
  });

  it('writes the package tree, the three sidecars and the navigation fragment into solutionRoot', async () => {
    const root = makeSolutionRepo();
    const solutionRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solution-tree-'));

    await publishSolution(root, solutionRoot);

    for (const file of [
      'backend/packages/alpha/package.yaml',
      'backend/packages/alpha/src/@api/alpha/alpha.ts',
      'backend/packages/alpha/src/database/migrations/0001_alpha.sql',
      'frontend/packages/alpha/package.yaml',
      'frontend/packages/alpha/src/app/domains/admin/apps/alpha/alpha.ts',
      'backend/business-rules/alpha/BR-ALPHA-001.md',
      'backend/manual/alpha/CONTEXT.md',
      'backend/module-definitions/alpha/alpha.module.yaml',
      'frontend/navigation-i18n/alpha/en.json',
      'frontend/navigation-i18n/alpha/es.json',
    ]) {
      assert.equal(fs.existsSync(path.join(solutionRoot, file)), true, file);
    }
    assert.equal(fs.readFileSync(path.join(solutionRoot, 'backend/packages/alpha/package.yaml'), 'utf8'), SOLUTION);
    assert.equal(
      fs.readFileSync(path.join(solutionRoot, 'backend/module-definitions/alpha/alpha.module.yaml'), 'utf8'),
      'module: alpha\n# ñ\n',
    );
  });

  it('never writes the mirror, even when solutionRoot is given', async () => {
    const root = makeSolutionRepo();
    const solutionRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solution-tree-'));

    await publishSolution(root, solutionRoot);

    assert.equal(fs.existsSync(path.join(root, 'packages')), false);
    assert.equal(fs.existsSync(path.join(root, 'packages/cli/src/templates/backend/module-definitions')), false);
  });
});

describe('publishPackage', () => {
  it('publishes exactly the declared paths of both halves', async () => {
    const root = makeRepo(VALID);
    // The frontend dictionary the navigation fragment reads from.
    for (const lang of ['en', 'es']) write(root, `frontend/public/i18n/navigation/${lang}.json`, '{}');

    await publish(root);

    for (const file of [
      'src/@api/alpha/alpha.ts',
      'src/@app/alpha/alpha.ts',
      'src/@bridges/providers/alpha.bridge.ts',
      'src/@config/alpha/alpha.config.ts',
      'src/assets/alpha.txt',
      'src/database/migrations/0001_alpha.sql',
      'src/database/procedures/alpha_proc/index.sql',
    ]) {
      assert.equal(fs.existsSync(templates(root, 'backend', file)), true, file);
    }
    assert.equal(
      fs.existsSync(templates(root, 'frontend', 'src/app/domains/admin/apps/alpha/alpha.ts')),
      true,
    );
    assert.equal(fs.existsSync(templates(root, 'frontend', 'public/i18n/alpha/en.json')), true);
  });

  it('publishes CONTEXT.md and processes.yaml of the owned bounded context, not of a foreign one', async () => {
    const root = makeRepo(VALID);
    for (const lang of ['en', 'es']) write(root, `frontend/public/i18n/navigation/${lang}.json`, '{}');
    write(root, 'blueprint/alpha/CONTEXT.md', '# alpha context\n');
    write(root, 'blueprint/alpha/processes.yaml', 'processes: []\n');
    write(root, 'blueprint/beta/CONTEXT.md', '# beta context\n');
    write(root, 'blueprint/beta/processes.yaml', 'processes: []\n');

    await publish(root);

    const manual = path.join(root, 'packages/cli/src/templates/backend/manual');
    assert.equal(fs.readFileSync(path.join(manual, 'alpha/CONTEXT.md'), 'utf8'), '# alpha context\n');
    assert.equal(fs.readFileSync(path.join(manual, 'alpha/processes.yaml'), 'utf8'), 'processes: []\n');
    assert.equal(fs.existsSync(path.join(manual, 'beta')), false);
  });

  it('does not publish a path the manifest does not declare', async () => {
    const root = makeRepo(VALID);
    for (const lang of ['en', 'es']) write(root, `frontend/public/i18n/navigation/${lang}.json`, '{}');

    await publish(root);

    assert.equal(fs.existsSync(templates(root, 'backend', 'src/@app/alpha/extra.ts')), false);
    assert.equal(fs.existsSync(templates(root, 'frontend', 'public/i18n/beta')), false);
  });

  it('copies the manifest into each published half', async () => {
    const root = makeRepo(VALID);
    for (const lang of ['en', 'es']) write(root, `frontend/public/i18n/navigation/${lang}.json`, '{}');

    await publish(root);

    for (const half of ['backend', 'frontend']) {
      assert.equal(
        fs.readFileSync(templates(root, half, 'package.yaml'), 'utf8'),
        VALID,
        half,
      );
    }
  });

  it('fails when a declared path does not exist, instead of skipping it', async () => {
    const root = makeRepo(VALID.replace('src/assets/alpha.txt', 'src/assets/missing.txt'));

    await assert.rejects(publish(root), /missing\.txt/);
  });

  it('rejects a path inside another bounded context and publishes nothing', async () => {
    const root = makeRepo(VALID.replace('src/@config/alpha', 'src/@bridges/beta/beta.bridge.ts'));

    await assert.rejects(
      publish(root),
      (error) =>
        error.message.includes('alpha.yaml') &&
        error.message.includes('src/@bridges/beta/beta.bridge.ts'),
    );
    assert.equal(fs.existsSync(path.join(root, 'packages')), false);
  });

  it('fails before writing when two manifests own the same bounded context', async () => {
    const root = makeRepo(VALID);
    write(
      root,
      'blueprint/packages/gamma.yaml',
      'name: gamma\nlabel: Gamma\nkind: framework\nbackend:\n  paths:\n    - src/@app/alpha\n',
    );

    await assert.rejects(
      publish(root),
      (error) =>
        error.message.includes('alpha') &&
        error.message.includes('alpha.yaml') &&
        error.message.includes('gamma.yaml'),
    );
    assert.equal(fs.existsSync(path.join(root, 'packages')), false);
  });

  it('rejects an invalid manifest through the TypeScript validator', async () => {
    const root = makeRepo(VALID + 'postInstall: rm -rf /\n');

    await assert.rejects(publish(root), /postInstall/);
  });
});

describe('findForeignBoundedContextPaths', () => {
  const boundedContexts = ['alpha', 'beta'];
  const manifest = (backend = [], frontend = []) => ({
    backend: { paths: backend },
    frontend: { paths: frontend },
    name: 'alpha',
  });

  it('flags a path in a bounded context the manifest does not own, in every subtree form', () => {
    const found = findForeignBoundedContextPaths({
      boundedContexts,
      manifest: manifest(
        ['src/@app/alpha', 'src/@bridges/beta/x'],
        ['public/i18n/beta', 'src/app/domains/admin/apps/beta'],
      ),
    });

    assert.deepEqual(
      found.map((entry) => entry.path),
      ['src/@bridges/beta/x', 'public/i18n/beta', 'src/app/domains/admin/apps/beta'],
    );
  });

  it('owns the bounded contexts it declares through @api or @app', () => {
    const found = findForeignBoundedContextPaths({
      boundedContexts,
      manifest: manifest(['src/@app/alpha', 'src/@api/beta', 'src/@bridges/beta'], ['public/i18n/beta']),
    });

    assert.deepEqual(found, []);
  });

  it('accepts own subtrees and shared zones', () => {
    const found = findForeignBoundedContextPaths({
      boundedContexts,
      manifest: manifest(
        [
          'src/@app/alpha',
          'src/@bridges/alpha',
          'src/@bridges/providers/x.bridge.ts',
          'src/@config/beta/x.ts',
          'src/assets/email',
          'src/database/migrations/0001.sql',
          'src/database/procedures/beta_proc',
        ],
        ['public/i18n/alpha'],
      ),
    });

    assert.deepEqual(found, []);
  });

  it('does not treat a name that is no bounded context as foreign', () => {
    const found = findForeignBoundedContextPaths({
      boundedContexts,
      manifest: manifest(['src/@app/alpha', 'src/@api/authorization-code']),
    });

    assert.deepEqual(found, []);
  });
});

describe('findBoundedContextCollisions', () => {
  const manifest = (name, ...paths) => ({ backend: { paths }, frontend: { paths: [] }, name });

  it('reports a bounded context declared through @api or @app by two manifests', () => {
    const found = findBoundedContextCollisions([
      manifest('one', 'src/@api/alpha', 'src/@app/beta'),
      manifest('two', 'src/@app/alpha'),
      manifest('three', 'src/@app/gamma'),
    ]);

    assert.deepEqual(found, [{ boundedContext: 'alpha', manifests: ['one', 'two'] }]);
  });

  it('reports nothing when each bounded context has one owner', () => {
    const found = findBoundedContextCollisions([
      manifest('one', 'src/@api/alpha', 'src/@app/alpha'),
      manifest('two', 'src/@app/beta', 'src/@bridges/alpha'),
    ]);

    assert.deepEqual(found, []);
  });
});

describe('the real manifests', () => {
  it('declare no path inside another bounded context of backend/src/@app', async () => {
    const manifests = await loadManifests('blueprint/packages');
    const boundedContexts = fs
      .readdirSync('backend/src/@app', { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);

    assert.equal(manifests.length, 13);
    assert.deepEqual(findBoundedContextCollisions(manifests), []);
    for (const manifest of manifests) {
      assert.deepEqual(
        findForeignBoundedContextPaths({ boundedContexts, manifest }),
        [],
        manifest.name,
      );
    }
  });
});
