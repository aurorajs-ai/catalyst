/**
 * The scaffold ships ONE developer-owned composition file per stack (D14/D16) and the two
 * one-time edits that make `nav-main.ts` and `aurora.provider.ts` read the generated composition
 * (`navigationIcons`, `auroraPortProviders`). Inspects the committed scaffold mirror and the
 * monorepo sources it is built from, the pattern `monorepo-mirror-artifacts.test.mjs` uses.
 *
 * Runner: `pnpm test:packager`.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const TEMPLATES = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates');
const read = (...segments) => fs.readFileSync(path.join(...segments), 'utf8');

const BACKEND_FILE = ['src', 'project.composition.ts'];
const FRONTEND_FILE = ['src', 'app', 'project.composition.ts'];

const BACKEND_EXPORTS = [
  'projectModules',
  'projectDrizzleSchema',
  'projectDrizzleRelations',
  'projectFieldSchemas',
  'projectBridges',
];
const FRONTEND_EXPORTS = [
  'projectRoutes',
  'projectNavigation',
  'projectNavigationIcons',
  'projectWidgetProviders',
  'projectProviders',
];

describe('the developer-owned composition files', () => {
  for (const [stack, segments, names] of [
    ['backend', BACKEND_FILE, BACKEND_EXPORTS],
    ['frontend', FRONTEND_FILE, FRONTEND_EXPORTS],
  ]) {
    const scaffold = read(TEMPLATES, stack, 'application', ...segments);
    const source = read(REPO_ROOT, stack, ...segments);

    it(`${stack}: the scaffold exports every project* name`, () => {
      for (const name of names) {
        assert.match(scaffold, new RegExp(`export const ${name}\\b`), name);
      }
    });

    it(`${stack}: carries no generated header and no \`any\``, () => {
      assert.ok(!scaffold.includes('@aurora-catalyst-generated'));
      assert.ok(!/\bany\b(?!thing)/.test(scaffold.replace(/\/\*[\s\S]*?\*\//g, '')));
    });

    it(`${stack}: opens with a header comment saying what belongs there`, () => {
      assert.match(scaffold, /^\/\*\*[\s\S]*?\*\//);
    });

    it(`${stack}: the monorepo copy is mirrored verbatim`, () => {
      assert.equal(scaffold, source);
    });
  }
});

describe('the one-time scaffold edits of the frontend', () => {
  const app = path.join(TEMPLATES, 'frontend', 'application', 'src', 'app');
  const navMain = read(app, 'domains', 'admin', 'layout', 'sidebar', 'nav-main.ts');
  const provider = read(app, 'aurora.provider.ts');
  const ports = read(app, 'aurora-port.providers.ts');
  const navData = read(app, 'domains', 'admin', 'navigation-data.ts');

  it('nav-main spreads navigationIcons and imports nothing from apps/', () => {
    assert.match(navMain, /\.\.\.navigationIcons/);
    assert.ok(!navMain.includes('apps/'));
  });

  it('aurora.provider spreads auroraPortProviders and binds no CurrentAccountService itself', () => {
    assert.match(provider, /\.\.\.auroraPortProviders/);
    assert.ok(!provider.includes('provide: CurrentAccountService'));
  });

  it('aurora-port.providers binds the anonymous account and ends with projectProviders', () => {
    assert.match(ports, /provide: CurrentAccountService, useClass: AnonymousCurrentAccountAdapter/);
    assert.match(ports, /\.\.\.projectProviders/);
    assert.ok(!ports.includes('CurrentAccountIamAdapter') && !ports.includes('apps/'));
  });

  it('navigation-data exports an empty navigationIcons', () => {
    assert.match(navData, /export const navigationIcons = \{/);
    assert.ok(!navData.includes('apps/'));
  });

  it('the monorepo binds the IAM adapter in its own aurora-port.providers', () => {
    const source = read(REPO_ROOT, 'frontend', 'src', 'app', 'aurora-port.providers.ts');
    assert.match(source, /provide: CurrentAccountService, useClass: CurrentAccountIamAdapter/);
    assert.match(source, /\.\.\.projectProviders/);
  });
});
