import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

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
): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamUser',
    apiDirectory: 'app/@api',
    appDirectory: 'app/@app',
    boundedContextName: 'iam',
    detailMode,
    hasI18n,
    moduleName: 'user',
    moduleNames: 'users',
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

describe('CodeWriter.generateFrontRoutes', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it('view mode (default): emits 3 routes (list + /new + /edit/:id) with DetailResolver and NewResolver imports', () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    makeCodeWriter(sandbox.srcDir).generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user'");
    expect(out).to.contain("path: 'user/new'");
    expect(out).to.contain("path: 'user/edit/:id'");
    expect(out).to.contain('userDetailResolver');
    expect(out).to.contain('userNewResolver');
    expect(out).to.contain('userListResolver');
    expect(out).to.contain('user-detail.component');
  });

  it('view mode (explicit): emits 3 routes identical to default', () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user'");
    expect(out).to.contain("path: 'user/new'");
    expect(out).to.contain("path: 'user/edit/:id'");
  });

  it('dialog mode: emits ONLY the list route — no /new, no /edit/:id, no detail component import', () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user'");
    expect(out).not.to.contain("path: 'user/new'");
    expect(out).not.to.contain("path: 'user/edit/:id'");
    expect(out).not.to.contain('user-detail.component');
    expect(out).not.to.contain('userDetailResolver');
    expect(out).not.to.contain('userNewResolver');
    expect(out).to.contain('userListResolver');
  });

  it('dialog mode: is idempotent — second call does not add another list route', () => {
    writeRoutesFile(sandbox.srcDir, 'iam');
    const writer = makeCodeWriter(sandbox.srcDir, 'dialog');

    writer.generateFrontRoutes();
    const after1 = readRoutes(sandbox.srcDir, 'iam');

    writer.generateFrontRoutes();
    const after2 = readRoutes(sandbox.srcDir, 'iam');

    expect((after2.match(/'user'/g) ?? []).length).to.equal(
      (after1.match(/'user'/g) ?? []).length,
    );
  });

  it('is a no-op when the routes file does not exist', () => {
    // No routes file written — should return without throwing.
    makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();
  });

  // ── i18n translations UI (Incremento 1) ──────────────────────────────────
  it('hasI18n=true, view mode: emits 5 routes — new/:id/:langId AND edit/:id/:langId ALONGSIDE (not replacing) edit/:id', () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    makeCodeWriter(sandbox.srcDir, 'view', true).generateFrontRoutes();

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

  it('hasI18n=false, view mode: does NOT emit new/:id/:langId — plain /new and /edit/:id only', () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    makeCodeWriter(sandbox.srcDir, 'view', false).generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user/new'");
    expect(out).not.to.contain("path: 'user/new/:id/:langId'");
    expect(out).to.contain("path: 'user/edit/:id'");
    expect(out).not.to.contain("path: 'user/edit/:id/:langId'");
  });

  it('hasI18n=true, dialog mode: still emits ONLY the list route — no per-language routes leak into dialog mode', () => {
    writeRoutesFile(sandbox.srcDir, 'iam');

    makeCodeWriter(sandbox.srcDir, 'dialog', true).generateFrontRoutes();

    const out = readRoutes(sandbox.srcDir, 'iam');
    expect(out).to.contain("path: 'user'");
    expect(out).not.to.contain("path: 'user/new'");
    expect(out).not.to.contain("path: 'user/new/:id/:langId'");
    expect(out).not.to.contain("path: 'user/edit/:id/:langId'");
  });

  // ── Reconciliation on front.detailMode change (regression for NG04002) ──
  // A module's `front.detailMode` can change AFTER the first generation. The
  // routes file must be reconciled on every run, not just on first creation.
  describe('detailMode reconciliation across regenerations', () => {
    it('dialog → view toggle: adds the missing detail routes and resolver imports', () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      // First generation: dialog mode — list route only.
      makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      // detailMode key removed from YAML / changed to view — regen runs again.
      makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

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

    it('view → dialog toggle: removes the detail routes and the now-unused resolver imports, leaves the list route untouched', () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      // First generation: view mode — list + /new + /edit/:id.
      makeCodeWriter(sandbox.srcDir, 'view').generateFrontRoutes();

      // detailMode switched to dialog — regen runs again.
      makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user'");
      expect(out).not.to.contain("path: 'user/new'");
      expect(out).not.to.contain("path: 'user/edit/:id'");
      expect(out).not.to.contain('userDetailResolver');
      expect(out).not.to.contain('userNewResolver');
      expect(out).to.contain('userListResolver');
    });

    it('view+i18n → dialog toggle: removes ALL detail routes, including the i18n variants', () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      makeCodeWriter(sandbox.srcDir, 'view', true).generateFrontRoutes();
      makeCodeWriter(sandbox.srcDir, 'dialog', true).generateFrontRoutes();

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

    it('dialog → view+i18n toggle: adds the base detail routes AND the i18n variants', () => {
      writeRoutesFile(sandbox.srcDir, 'iam');

      makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();
      makeCodeWriter(sandbox.srcDir, 'view', true).generateFrontRoutes();

      const out = readRoutes(sandbox.srcDir, 'iam');
      expect(out).to.contain("path: 'user/new'");
      expect(out).to.contain("path: 'user/new/:id/:langId'");
      expect(out).to.contain("path: 'user/edit/:id'");
      expect(out).to.contain("path: 'user/edit/:id/:langId'");
    });

    it('view mode: second run on an already-reconciled file is a no-op (byte-identical)', () => {
      writeRoutesFile(sandbox.srcDir, 'iam');
      const writer = makeCodeWriter(sandbox.srcDir, 'view');

      writer.generateFrontRoutes();
      const after1 = readRoutes(sandbox.srcDir, 'iam');

      writer.generateFrontRoutes();
      const after2 = readRoutes(sandbox.srcDir, 'iam');

      expect(after2).to.equal(after1);
    });

    it('dialog mode: second run on an already-reconciled file is a no-op (byte-identical)', () => {
      writeRoutesFile(sandbox.srcDir, 'iam');
      const writer = makeCodeWriter(sandbox.srcDir, 'dialog');

      writer.generateFrontRoutes();
      const after1 = readRoutes(sandbox.srcDir, 'iam');

      writer.generateFrontRoutes();
      const after2 = readRoutes(sandbox.srcDir, 'iam');

      expect(after2).to.equal(after1);
    });

    it('reconciles only this module’s block: on dialog toggle, leaves another module’s route and a hand-written guard on the list route untouched', () => {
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

      makeCodeWriter(sandbox.srcDir, 'dialog').generateFrontRoutes();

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
});
