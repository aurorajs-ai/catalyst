import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { ExcludedOperationEntry } from '../../../../src/generator/domain/excluded-operations.js';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

interface Sandbox {
  cleanup: () => void;
  originalCwd: string;
  root: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-routes-'));
  const srcDir = path.join(root, 'src');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
      },
    }),
    'utf8',
  );

  const originalCwd = process.cwd();
  process.chdir(root);

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(root, { force: true, recursive: true });
    },
    originalCwd,
    root,
    srcDir,
  };
}

function makeCodeWriter(
  srcDir: string,
  detailMode?: 'dialog' | 'view',
  hasI18n = false,
  excludedOperations: ExcludedOperationEntry[] = [],
): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamUser',
    apiDirectory: 'app/@api',
    appDirectory: 'app/@app',
    boundedContextName: 'iam',
    detailMode,
    excludedOperations,
    hasI18n,
    moduleName: 'user',
    moduleNames: 'users',
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

/** Write a minimal bc.routes.ts that generateFrontRoutes can append to. */
function writeRoutesFile(srcDir: string, bcKebab: string): string {
  const dir = path.join(srcDir, 'app', 'domains', 'admin', 'apps', bcKebab);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${bcKebab}.routes.ts`);
  fs.writeFileSync(
    file,
    `import type { Routes } from '@angular/router';\n\nexport const iamRoutes: Routes = [];\n`,
    'utf8',
  );
  return file;
}

function readRoutes(srcDir: string, bcKebab: string): string {
  return fs.readFileSync(
    path.join(
      srcDir,
      'app',
      'domains',
      'admin',
      'apps',
      bcKebab,
      `${bcKebab}.routes.ts`,
    ),
    'utf8',
  );
}

/** Write an arbitrary, hand-crafted bc.routes.ts (fixtures the generator itself would never produce: spreads, aliased imports, custom routes, non-standard formatting). */
function writeRawRoutesFile(
  srcDir: string,
  bcKebab: string,
  content: string,
): string {
  const dir = path.join(srcDir, 'app', 'domains', 'admin', 'apps', bcKebab);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${bcKebab}.routes.ts`);
  fs.writeFileSync(file, content, 'utf8');
  return file;
}

describe('CodeWriter.generateFrontRoutes', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it('view mode (default): emits 3 routes (list + /new + /edit/:id) with DetailResolver and NewResolver imports, from the data-access sub-barrel, never the deep resolvers file', async () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    await makeCodeWriter(sandbox.srcDir).generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user'");
    expect(out).to.contain("path: 'user/new'");
    expect(out).to.contain("path: 'user/edit/:id'");
    expect(out).to.contain('userDetailResolver');
    expect(out).to.contain('userNewResolver');
    expect(out).to.contain('userListResolver');
    expect(out).to.contain('user-detail.component');
    // HR-BARRELS-004: the sub-barrel, never the deep resolvers file.
    expect(out).to.contain("from './user/data-access';");
    expect(out).not.to.contain('user.resolvers');
  });

  it('view mode (explicit): emits 3 routes identical to default', async () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user'");
    expect(out).to.contain("path: 'user/new'");
    expect(out).to.contain("path: 'user/edit/:id'");
  });

  it('dialog mode: emits ONLY the list route — no /new, no /edit/:id, no detail component import', async () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user'");
    expect(out).not.to.contain("path: 'user/new'");
    expect(out).not.to.contain("path: 'user/edit/:id'");
    expect(out).not.to.contain('user-detail.component');
    expect(out).not.to.contain('userDetailResolver');
    expect(out).not.to.contain('userNewResolver');
    expect(out).to.contain('userListResolver');
  });

  it('dialog mode: is idempotent — second call does not add another list route', async () => {
    writeRoutesFile(sandbox.srcDir, 'iam');
    const writer = makeCodeWriter(sandbox.srcDir, 'dialog');

    await writer.generateFrontRoutes();
    const after1 = readRoutes(sandbox.srcDir, 'iam');

    await writer.generateFrontRoutes();
    const after2 = readRoutes(sandbox.srcDir, 'iam');

    expect((after2.match(/'user'/g) ?? []).length).to.equal(
      (after1.match(/'user'/g) ?? []).length,
    );
  });

  it('is a no-op when the routes file does not exist', async () => {
    // No routes file written — should return without throwing.
    await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();
  });

  // ── i18n translations UI (Incremento 1) ──────────────────────────────────
  it('hasI18n=true, view mode: emits 5 routes — new/:id/:langId AND edit/:id/:langId ALONGSIDE (not replacing) edit/:id', async () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    await makeCodeWriter(sandbox.srcDir, 'view', true).generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user'");
    expect(out).to.contain("path: 'user/new'");
    expect(out).to.contain("path: 'user/new/:id/:langId'");
    // BOTH edit routes: the actions-column Edit navigates to
    // ['/<bc>/<mod>/edit', id] (2 segments) — dropping the base edit/:id route
    // in favor of edit/:id/:langId leaves that click dead (no route matches).
    // The base route pins no :langId → DetailResolver sends no header → the
    // server resolves APP_FALLBACK_LANG (D11); the translations cell keeps
    // navigating to the 3-segment variant.
    expect(out).to.contain("path: 'user/edit/:id'");
    expect(out).to.contain("path: 'user/edit/:id/:langId'");
    // The per-language "new translation" route reuses the same resolver/mode
    // as the plain /new route (increment 1 scope: no new resolver).
    expect(out).to.contain('userNewResolver');
    expect(out).to.contain('userDetailResolver');
  });

  it('hasI18n=false, view mode: does NOT emit new/:id/:langId — plain /new and /edit/:id only', async () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    await makeCodeWriter(sandbox.srcDir, 'view', false).generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user/new'");
    expect(out).not.to.contain("path: 'user/new/:id/:langId'");
    expect(out).to.contain("path: 'user/edit/:id'");
    expect(out).not.to.contain("path: 'user/edit/:id/:langId'");
  });

  it('hasI18n=true, dialog mode: still emits ONLY the list route — no per-language routes leak into dialog mode', async () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    await makeCodeWriter(sandbox.srcDir, 'dialog', true).generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user'");
    expect(out).not.to.contain("path: 'user/new'");
    expect(out).not.to.contain("path: 'user/new/:id/:langId'");
    expect(out).not.to.contain("path: 'user/edit/:id/:langId'");
  });

  // ── excludedOperations gating (static-graphql-documents R1 follow-up) ───
  // The backend can genuinely lack `create`/`updateById` for an aggregate
  // (excludedOperations); a `/new` or `/edit/:id` route pointing at a
  // NewResolver/DetailResolver whose mutation doesn't exist is a dead click.
  describe('excludedOperations gating', () => {
    it('create excluded, view mode: omits /new (and the i18n /new/:id/:langId variant), keeps /edit/:id', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', true, ['create']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/new/:id/:langId'");
      expect(out).to.contain("path: 'user/edit/:id'");
      expect(out).to.contain("path: 'user/edit/:id/:langId'");
      expect(out).not.to.contain('userNewResolver');
      expect(out).to.contain('userDetailResolver');
    });

    it('updateById excluded, view mode: omits /edit/:id (and the i18n /edit/:id/:langId variant), keeps /new', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', true, ['updateById']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/new/:id/:langId'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect(out).not.to.contain("path: 'user/edit/:id/:langId'");
      expect(out).not.to.contain('userDetailResolver');
      expect(out).to.contain('userNewResolver');
    });

    it('both create and updateById excluded, view mode: no detail routes at all, only the list route survives', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', false, ['create', 'updateById']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect(out).not.to.contain('userNewResolver');
      expect(out).not.to.contain('userDetailResolver');
      expect(out).to.contain('userListResolver');
    });

    it('paginate excluded, view mode: no list route and no ListResolver import, /new and /edit/:id still inserted', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', false, ['paginate']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain("path: 'user'");
      expect(out).not.to.contain('userListResolver');
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/edit/:id'");
    });

    it('findById excluded, view mode: omits every detail route (no detail component, no DetailResolver), keeps the list route', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', true, ['findById']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/new/:id/:langId'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect(out).not.to.contain("path: 'user/edit/:id/:langId'");
      expect(out).not.to.contain('userDetailResolver');
      expect(out).not.to.contain('user-detail.component');
    });

    it('findById excluded from [rest] only, view mode: the detail routes stay', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', false, [
        { layers: ['rest'], operation: 'findById' },
      ]).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/edit/:id'");
    });

    it('reconciliation: findById later excluded removes the stale /new and /edit/:id routes', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();
      await makeCodeWriter(sandbox.srcDir, 'view', false, ['findById']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect(out).not.to.contain('user-detail.component');
    });

    it('reconciliation: paginate later excluded removes the stale list route and its ListResolver import, keeps the detail routes', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();
      expect(readRoutes(sandbox.srcDir, 'iam')).to.contain('userListResolver');

      await makeCodeWriter(sandbox.srcDir, 'view', false, ['paginate']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain("path: 'user',");
      expect(out).not.to.contain('user-list.component');
      expect(out).not.to.contain('userListResolver');
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/edit/:id'");
    });

    it('reconciliation: paginate later excluded in dialog mode removes the stale list route', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();
      await makeCodeWriter(sandbox.srcDir, 'dialog', false, ['paginate']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain("path: 'user'");
      expect(out).not.to.contain('userListResolver');
    });

    it('reconciliation: paginate later excluded leaves a hand-written route at the list path untouched (ownership)', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';\n\nexport const iamRoutes: Routes = [\n  {\n    path: 'user',\n    loadComponent: () => import('./user/custom-user-page.component'),\n  },\n];\n`,
      );

      await makeCodeWriter(sandbox.srcDir, 'dialog', false, ['paginate']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).to.contain('custom-user-page.component');
    });

    // add-excluded-operation-layers: the route belongs to the `ui` layer.
    it('create excluded from [api, ui], view mode: omits /new and the i18n variant, keeps /edit/:id', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', true, [
        { layers: ['api', 'ui'], operation: 'create' },
      ]).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/new/:id/:langId'");
      expect(out).not.to.contain('userNewResolver');
      expect(out).to.contain("path: 'user/edit/:id'");
    });

    it('create excluded from [api] only, view mode: keeps /new, its i18n variant and the NewResolver', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', true, [
        { layers: ['api'], operation: 'create' },
      ]).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/new/:id/:langId'");
      expect(out).to.contain('userNewResolver');
    });

    it('updateById excluded from [ui], view mode: omits /edit/:id like the plain string', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', false, [
        { layers: ['ui'], operation: 'updateById' },
      ]).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect(out).to.contain("path: 'user/new'");
    });

    it('reconciliation: create later excluded from [api, ui] removes the stale /new route', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();
      await makeCodeWriter(sandbox.srcDir, 'view', false, [
        { layers: ['api', 'ui'], operation: 'create' },
      ]).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/edit/:id'");
    });

    it('neither excluded: unaffected (baseline, no regression)', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', false, []).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/edit/:id'");
    });

    it('dialog mode: excludedOperations is a no-op (dialog mode already emits zero detail routes)', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'dialog', false, ['create', 'updateById']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
    });

    it('reconciliation: create later excluded on a previously-generated view-mode module removes the stale /new route', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();
      await makeCodeWriter(sandbox.srcDir, 'view', false, ['create']).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/edit/:id'");
    });
  });

  // ── Reconciliation on front.detailMode change (regression for NG04002) ──
  // A module's `front.detailMode` can change AFTER the first generation. The
  // routes file must be reconciled on every run, not just on first creation.
  describe('detailMode reconciliation across regenerations', () => {
    it('dialog → view toggle: adds the missing detail routes and resolver imports', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      // First generation: dialog mode — list route only.
      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      // detailMode key removed from YAML / changed to view — regen runs again.
      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/edit/:id'");
      expect(out).to.contain('userDetailResolver');
      expect(out).to.contain('userNewResolver');
      expect(out).to.contain('userListResolver');
      // Exactly one list route — reconciliation must not duplicate it.
      expect((out.match(/path: 'user'/g) ?? []).length).to.equal(1);
    });

    it('view → dialog toggle: removes the detail routes and the now-unused resolver imports, leaves the list route untouched', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      // First generation: view mode — list + /new + /edit/:id.
      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

      // detailMode switched to dialog — regen runs again.
      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect(out).not.to.contain('userDetailResolver');
      expect(out).not.to.contain('userNewResolver');
      expect(out).to.contain('userListResolver');
    });

    it('view+i18n → dialog toggle: removes ALL detail routes, including the i18n variants', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', true).generateFrontRoutes();
      await makeCodeWriter(sandbox.srcDir, 'dialog', true).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/new/:id/:langId'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect(out).not.to.contain("path: 'user/edit/:id/:langId'");
      expect(out).not.to.contain('userDetailResolver');
      expect(out).not.to.contain('userNewResolver');
      expect(out).to.contain('userListResolver');
    });

    it('dialog → view+i18n toggle: adds the base detail routes AND the i18n variants', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();
      await makeCodeWriter(sandbox.srcDir, 'view', true).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/new/:id/:langId'");
      expect(out).to.contain("path: 'user/edit/:id'");
      expect(out).to.contain("path: 'user/edit/:id/:langId'");
    });

    it('view mode: second run on an already-reconciled file is a no-op (byte-identical)', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');
      const writer = makeCodeWriter(sandbox.srcDir, 'view');

      await writer.generateFrontRoutes();
      const after1 = readRoutes(sandbox.srcDir, 'iam');

      await writer.generateFrontRoutes();
      const after2 = readRoutes(sandbox.srcDir, 'iam');

      expect(after2).to.equal(after1);
    });

    it('dialog mode: second run on an already-reconciled file is a no-op (byte-identical)', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');
      const writer = makeCodeWriter(sandbox.srcDir, 'dialog');

      await writer.generateFrontRoutes();
      const after1 = readRoutes(sandbox.srcDir, 'iam');

      await writer.generateFrontRoutes();
      const after2 = readRoutes(sandbox.srcDir, 'iam');

      expect(after2).to.equal(after1);
    });

    it('reconciles only this module’s block: on dialog toggle, leaves another module’s route and a hand-written guard on the list route untouched', async () => {
      const dir = path.join(
        sandbox.srcDir,
        'app',
        'domains',
        'admin',
        'apps',
        'iam',
      );
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, 'iam.routes.ts');
      fs.writeFileSync(
        file,
        `import type { Routes } from '@angular/router';
import { companyListResolver } from './company/data-access/company.resolvers';
import {
  userDetailResolver,
  userListResolver,
  userNewResolver,
} from './user/data-access/user.resolvers';
import { SomeGuard } from './some.guard';

export const iamRoutes: Routes = [
  {
    path: 'company',
    loadComponent: () => import('./company/features/company-list.component'),
    resolve: { pagination: companyListResolver },
  },
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
    canActivate: [SomeGuard],
  },
  {
    path: 'user/new',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'new' },
    resolve: { init: userNewResolver },
  },
  {
    path: 'user/edit/:id',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: userDetailResolver },
  },
];
`,
        'utf8',
      );

      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      // Other module's route and import untouched.
      expect(out).to.contain("path: 'company'");
      expect(out).to.contain('companyListResolver');
      // Hand-written customization on the list route survives (not rewritten).
      expect(out).to.contain("path: 'user'");
      expect(out).to.contain('canActivate: [SomeGuard]');
      // This module's detail routes + now-unused resolver imports are gone.
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect(out).not.to.contain('userDetailResolver');
      expect(out).not.to.contain('userNewResolver');
      expect(out).to.contain('userListResolver');
    });
  });

  // ── HR-BARRELS-004: resolver imports from the data-access sub-barrel ────
  // The routes generator used to emit the resolver import by deep path
  // (`./<module>/data-access/<module>.resolvers`), which HR-BARRELS-004
  // flags — a deep import into a folder that has its own `index.ts`. The
  // fix targets the sub-barrel (`./<module>/data-access`), never the
  // MODULE barrel (`./<module>`), which re-exports `./features` and would
  // drag every feature component into the routes chunk. First-generation
  // coverage lives in the "view mode (default)" test above; this block
  // covers migrating an ALREADY-generated file off the deep path.
  describe('HR-BARRELS-004: data-access sub-barrel import', () => {
    const rawFixture = `import type { Routes } from '@angular/router';
import {
  userDetailResolver,
  userListResolver,
  userNewResolver,
} from './user/data-access/user.resolvers';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
  },
  {
    path: 'user/new',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'new' },
    resolve: { init: userNewResolver },
  },
  {
    path: 'user/edit/:id',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: userDetailResolver },
  },
];
`;

    it('migrates a pre-existing deep-path resolver import to the data-access sub-barrel on regeneration, keeping loadComponent specifiers byte-identical', async () => {
      writeRawRoutesFile(sandbox.srcDir, 'iam', rawFixture);

      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain('user.resolvers');
      // Exactly one declaration imports named specifiers from the
      // sub-barrel — the migration must not leave a stray duplicate.
      expect(
        (out.match(/from '\.\/user\/data-access';/g) ?? []).length,
      ).to.equal(1);
      // The three `loadComponent` lines (AC2) must stay byte-identical to
      // the fixture — compared literally, line by line, not with a loose
      // `.contain`.
      const outLines = out.split('\n').map((l) => l.trim());
      const expectedLoadComponentLines = rawFixture
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.startsWith('loadComponent:'));
      expect(expectedLoadComponentLines).to.have.lengthOf(3);
      for (const line of expectedLoadComponentLines) {
        expect(outLines).to.contain(line);
      }

      expect(
        outLines.filter((l) => l.startsWith('loadComponent:')),
      ).to.deep.equal(expectedLoadComponentLines);
    });

    it('both forms present: merges a legacy named import into the sub-barrel by LOCAL BINDING, keeping an aliased specifier bound even when its exported name collides with an existing plain import', async () => {
      // Sub-barrel import already present (e.g. left by a partial prior
      // run) with `userNewResolver` imported PLAIN. The legacy import
      // re-imports the SAME export under an ALIAS (`wizardInit`) plus one
      // more resolver — deduping by exported name would treat
      // `userNewResolver as wizardInit` as "already imported" and drop it,
      // stranding every `wizardInit` reference (TS2304).
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { userListResolver, userNewResolver } from './user/data-access';
import {
  userNewResolver as wizardInit,
  userDetailResolver,
} from './user/data-access/user.resolvers';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
  },
  {
    path: 'user/new',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'new' },
    resolve: { init: wizardInit },
  },
  {
    path: 'user/edit/:id',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: userDetailResolver },
  },
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain('user.resolvers');
      // Merged into ONE declaration for the sub-barrel's named imports.
      const namedImportLines = out
        .split('\n')
        .filter((l) => l.includes("from './user/data-access';"));
      expect(namedImportLines.length).to.equal(1);
      // Every referenced identifier is still bound: the alias survives...
      expect(out).to.contain('userNewResolver as wizardInit');
      expect(out).to.contain('resolve: { init: wizardInit }');
      // ...alongside the plain import it does NOT collide with.
      expect(out).to.contain('userDetailResolver');
      expect(out).to.contain('resolve: { item: userDetailResolver }');
    });

    it('both forms present: a legacy namespace import is NOT deleted — its specifier is rewritten in place instead of being fused into the sub-barrel import', async () => {
      // A namespace import has no named-import form to merge into; the fix
      // must rewrite its OWN module specifier rather than calling
      // `.remove()` on it (which would strand every `userResolvers.*` use).
      // Dialog mode + a list-only fixture keeps this test isolated from the
      // unrelated detail-route reconciliation (view mode would otherwise
      // insert/import `user/new` and `user/edit/:id` on top of this fixture).
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { userListResolver } from './user/data-access';
import * as userResolvers from './user/data-access/user.resolvers';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userResolvers.userListResolver },
  },
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain('user.resolvers');
      expect(out).to.contain(
        "import * as userResolvers from './user/data-access';",
      );
      expect(out).to.contain(
        'resolve: { pagination: userResolvers.userListResolver }',
      );
    });
  });

  // ── Adversarial code-review hardening (10 confirmed root causes) ────────
  describe('reconciliation hardening (adversarial review findings)', () => {
    it('[Finding 1] recognizes double-quoted path literals and does not duplicate the module block on reconciliation', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from "@angular/router";
import { userDetailResolver, userListResolver, userNewResolver } from "./user/data-access/user.resolvers";

export const iamRoutes: Routes = [
  {
    path: "user",
    loadComponent: () => import("./user/features/user-list.component"),
    resolve: { pagination: userListResolver },
  },
  {
    path: "user/new",
    loadComponent: () => import("./user/features/user-detail.component"),
    data: { mode: "new" },
    resolve: { init: userNewResolver },
  },
  {
    path: "user/edit/:id",
    loadComponent: () => import("./user/features/user-detail.component"),
    data: { mode: "edit" },
    resolve: { item: userDetailResolver },
  },
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      // No single-quoted duplicate was appended alongside the double-quoted originals.
      expect(out).not.to.contain("path: 'user'");
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect((out.match(/path: /g) ?? []).length).to.equal(3);
    });

    it('[Finding 2] does not crash on a spread element in the routes array, and still reconciles the module block', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { sharedRoutes } from './shared.routes';

export const iamRoutes: Routes = [
  ...sharedRoutes,
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain('...sharedRoutes');
      expect(out).to.contain("path: 'user'");
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/edit/:id'");
    });

    it('[Finding 3] leaves a hand-written custom route sharing a codegen path untouched (ownership check), while removing the codegen-owned detail route', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { userDetailResolver, userListResolver } from './user/data-access/user.resolvers';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
  },
  {
    path: 'user/new',
    loadComponent: () => import('./user/features/user-onboarding-wizard.component'),
  },
  {
    path: 'user/edit/:id',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: userDetailResolver },
  },
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      // Hand-written custom wizard route at the SAME path survives.
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain('user-onboarding-wizard.component');
      // The codegen-owned edit route IS removed.
      expect(out).not.to.contain("path: 'user/edit/:id'");
    });

    it('[Finding 4] keeps an aliased resolver import that is still used under its alias', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { userListResolver, userNewResolver as wizardInit } from './user/data-access/user.resolvers';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
  },
  {
    path: 'user/new',
    loadComponent: () => import('./user/features/user-onboarding-wizard.component'),
    resolve: { init: wizardInit },
  },
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain('userNewResolver as wizardInit');
      expect(out).to.contain('resolve: { init: wizardInit }');
    });

    it('[Finding 5] removes stale i18n detail routes when a module drops hasI18n while staying in view mode', async () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      await makeCodeWriter(sandbox.srcDir, 'view', true).generateFrontRoutes();
      await makeCodeWriter(sandbox.srcDir, 'view', false).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/new/:id/:langId'");
      expect(out).to.contain("path: 'user/edit/:id'");
      expect(out).not.to.contain("path: 'user/edit/:id/:langId'");
    });

    it('[Finding 6] inserts backfilled detail routes BEFORE a trailing wildcard catch-all route', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { userListResolver } from './user/data-access/user.resolvers';
import { NotFoundComponent } from './not-found.component';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
  },
  {
    path: '**',
    component: NotFoundComponent,
  },
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      const wildcardIndex = out.indexOf("path: '**'");
      const newIndex = out.indexOf("path: 'user/new'");
      const editIndex = out.indexOf("path: 'user/edit/:id'");
      expect(wildcardIndex).to.be.greaterThan(-1);
      expect(newIndex).to.be.greaterThan(-1);
      expect(editIndex).to.be.greaterThan(-1);
      expect(newIndex).to.be.lessThan(wildcardIndex);
      expect(editIndex).to.be.lessThan(wildcardIndex);
    });

    it('[Finding 7] removes ALL duplicate stale detail routes for the same path, not just the first', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { userDetailResolver, userListResolver } from './user/data-access/user.resolvers';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
  },
  {
    path: 'user/edit/:id',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: userDetailResolver },
  },
  {
    path: 'user/edit/:id',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: userDetailResolver },
  },
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect((out.match(/path: 'user\/edit\/:id'/g) ?? []).length).to.equal(0);
    });

    it('[Finding 8] does not re-add a resolver import the user deliberately removed after replacing the route’s resolve', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { customListLoader } from './user/custom-list-loader';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: customListLoader },
  },
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).not.to.contain('userListResolver');
      expect(out).to.contain('customListLoader');
    });

    it('[Finding 9] makes ZERO disk writes when reconciliation is a true no-op (no unconditional save)', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { userListResolver } from './user/data-access';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
  },
];
`,
      );

      const originalWriteFileSync = fs.writeFileSync;
      let writeCount = 0;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (fs as any).writeFileSync = (...args: unknown[]) => {
        writeCount += 1;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (originalWriteFileSync as any)(...args);
      };

      try {
        await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();
      } finally {
        fs.writeFileSync = originalWriteFileSync;
      }

      expect(writeCount).to.equal(0);
    });

    it('[Finding 10] a property KEY that collides with a resolver name does not block the import from being removed', async () => {
      writeRawRoutesFile(
        sandbox.srcDir,
        'iam',
        `import type { Routes } from '@angular/router';
import { userDetailResolver, userListResolver } from './user/data-access';

export const iamRoutes: Routes = [
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
    data: { userDetailResolver: false },
  },
  {
    path: 'user/edit/:id',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: userDetailResolver },
  },
];
`,
      );

      await makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      // The hand-written key collision on the list route survives verbatim.
      expect(out).to.contain('data: { userDetailResolver: false }');
      // But the import specifier for the now-truly-unused resolver is gone.
      const importLineMatch = out.match(
        /import \{([^}]*)\} from '\.\/user\/data-access';/,
      );
      expect(importLineMatch).to.not.equal(null);
      expect(importLineMatch?.[1]).to.not.contain('userDetailResolver');
      expect(importLineMatch?.[1]).to.contain('userListResolver');
    });
  });
});
