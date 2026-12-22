/**
 * Spec for the mobile version of the root files the packager publishes into
 * `packages/cli/src/templates/mobile/monorepo`.
 *
 * `catalyst new --mobile` copies that tree over the base one (`templates/monorepo`), so it holds
 * only what differs from the base or exists only with mobile. `monorepo.test.mjs` pins the base
 * side and stays unchanged; this file pins the other half, over the REAL root files.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fg from 'fast-glob';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { before, describe, it } from 'node:test';
import { parse as parseYaml } from 'yaml';
import {
  buildMobileMonorepo,
  editPackageJson,
  editPnpmWorkspace,
  MOBILE_ONLY_FILES,
} from './monorepo.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const TEMPLATES = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates');

// See monorepo.test.mjs: the editors' console output breaks the runner's IPC channel.
console.log = () => {};

const tempDir = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));
const readJson = (root, relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));

/** Both versions of one root file, edited from the real source. */
async function bothVersions(file, edit) {
  const versions = {};
  for (const mobile of [false, true]) {
    const publishDir = tempDir('packager-mobile-root-');
    fs.copyFileSync(path.join(REPO_ROOT, file), path.join(publishDir, file));
    await edit(publishDir, { mobile });
    versions[mobile ? 'mobile' : 'base'] = fs.readFileSync(path.join(publishDir, file), 'utf8');
  }
  return versions;
}

describe('package.json with the mobile application', () => {
  let base;
  let mobile;

  before(async () => {
    const versions = await bothVersions('package.json', editPackageJson);
    base = JSON.parse(versions.base);
    mobile = JSON.parse(versions.mobile);
  });

  it('adds only the mobile scripts to the base ones, and the theme check that guards them', () => {
    const added = Object.keys(mobile.scripts).filter((name) => !(name in base.scripts));

    assert.deepEqual(
      added.sort(),
      ['mobile:build', 'mobile:dev', 'mobile:test', 'test:theme', 'theme:mobile'],
    );
    for (const name of Object.keys(base.scripts)) assert.equal(mobile.scripts[name], base.scripts[name], name);
  });

  it('still drops the scripts that serve this repository only', () => {
    for (const name of ['theme:adapt', 'test:packager', 'cli:test', 'core:test', 'release:cli']) {
      assert.equal(name in mobile.scripts, false, name);
    }
  });

  it('differs from the base template in nothing but its scripts', () => {
    assert.deepEqual({ ...mobile, scripts: undefined }, { ...base, scripts: undefined });
  });
});

describe('pnpm-workspace.yaml with the mobile application', () => {
  let base;
  let mobile;

  before(async () => {
    const versions = await bothVersions('pnpm-workspace.yaml', editPnpmWorkspace);
    base = parseYaml(versions.base);
    mobile = parseYaml(versions.mobile);
  });

  it('lists the mobile workspace and no packages/ entry', () => {
    assert.ok(mobile.packages.includes('mobile'));
    assert.deepEqual(
      mobile.packages.filter((entry) => entry !== 'mobile'),
      base.packages,
    );
    assert.equal(mobile.packages.some((entry) => entry.startsWith('packages/')), false);
  });

  it('keeps the Capacitor overrides, so the install resolves one @capacitor/core', () => {
    const added = Object.keys(mobile.overrides).filter((name) => !(name in base.overrides));

    assert.ok(added.length > 0, 'the overrides of @aparajita/capacitor-secure-storage are missing');
    assert.ok(added.includes('plist@3'), 'the security override of plist is missing');
    assert.ok(added.every((name) => name.startsWith('@aparajita/capacitor-secure-storage>') || name === 'plist@3'));
    for (const name of Object.keys(base.overrides)) assert.equal(mobile.overrides[name], base.overrides[name]);
  });

  it('is the base file plus those entries', () => {
    const { packages: _basePackages, overrides: _baseOverrides, ...baseRest } = base;
    const { packages: _mobilePackages, overrides: _mobileOverrides, ...mobileRest } = mobile;

    assert.deepEqual(mobileRest, baseRest);
  });
});

describe('the root files that exist only with mobile', () => {
  let published;

  before(async () => {
    published = tempDir('packager-mobile-monorepo-');
    await buildMobileMonorepo({ publishDir: published, sourceRoot: REPO_ROOT });
  });

  const files = () => fg.sync('**/*', { cwd: published, dot: true });

  it('holds the shared files and the mobile-only ones, and nothing else', () => {
    const expected = [
      'CLAUDE.md',
      '.claude/skills/REGISTRY.md',
      'package.json',
      'pnpm-workspace.yaml',
      ...fg.sync(MOBILE_ONLY_FILES, { cwd: REPO_ROOT, dot: true }),
    ];

    assert.deepEqual(files().sort(), expected.sort());
  });

  it('ships the skill whole, the dev server script and the palette generator with the tests its docs promise', () => {
    const shipped = files();

    assert.ok(shipped.includes('.claude/skills/catalyst-mobile/SKILL.md'));
    assert.ok(shipped.includes('scripts/mobile-dev.ts'));
    assert.deepEqual(
      shipped.filter((file) => file.startsWith('scripts/theme/')).sort(),
      [
        'scripts/theme/color.ts',
        'scripts/theme/mobile-contrast.test.ts',
        'scripts/theme/mobile-palettes.drift.test.ts',
        'scripts/theme/mobile-palettes.ts',
        'scripts/theme/mobile-styles.test.ts',
      ],
    );
  });

  it('ships every file byte-equal to its source, except the two derived files', () => {
    for (const file of files()) {
      if (file === 'package.json' || file === 'pnpm-workspace.yaml') continue;
      assert.equal(
        fs.readFileSync(path.join(published, file), 'utf8'),
        fs.readFileSync(path.join(REPO_ROOT, file), 'utf8'),
        file,
      );
    }
  });

  it('keeps the mobile entries of the harness files that the base template removes', () => {
    const claude = fs.readFileSync(path.join(published, 'CLAUDE.md'), 'utf8');
    const registry = fs.readFileSync(path.join(published, '.claude/skills/REGISTRY.md'), 'utf8');

    assert.match(claude, /read `mobile\/CLAUDE\.md`/);
    assert.match(claude, /skills\/catalyst-mobile:\{/);
    assert.match(registry, /`catalyst-mobile`/);
  });

  it('gives every shipped test a script that runs it', () => {
    const { scripts } = readJson(published, 'package.json');
    const tests = files().filter((file) => file.endsWith('.test.ts'));

    assert.ok(tests.length > 0);
    for (const file of tests) assert.match(file, /^scripts\/theme\//);
    assert.match(scripts['test:theme'], /scripts\/theme\/\*\*\/\*\.test\.ts/);
  });
});

describe('the mobile version aborts when a source file is missing', () => {
  it('names the pattern that matched nothing', async () => {
    await assert.rejects(
      buildMobileMonorepo({ publishDir: tempDir('packager-mobile-abort-'), sourceRoot: tempDir('packager-empty-') }),
      /"package\.json" matched nothing/,
    );
  });
});

describe('the committed mobile mirror', () => {
  const overlay = path.join(TEMPLATES, 'mobile', 'monorepo');
  const base = path.join(TEMPLATES, 'monorepo');

  it('resolves every path a mobile script references against the base template plus itself', () => {
    const { scripts } = readJson(overlay, 'package.json');

    for (const [name, command] of Object.entries(scripts)) {
      for (const [referenced] of command.matchAll(/(?:scripts|\.claude|packages)\/[^\s"']+/g)) {
        const found = [overlay, base].some((root) => fg.sync(referenced, { cwd: root, onlyFiles: false }).length > 0);
        assert.ok(found, `script "${name}" references "${referenced}", which neither template holds`);
      }
    }
  });

  it('resolves every relative import of a shipped script inside the project it lands in', () => {
    const imports = /(?:\bfrom\s*|\bimport\s*)\(?\s*['"](\.[^'"]+)['"]/g;
    const scripts = fg.sync('scripts/**/*.ts', { cwd: overlay });
    assert.ok(scripts.length > 0, 'expected shipped scripts in the mobile mirror');

    for (const script of scripts) {
      const source = fs.readFileSync(path.join(overlay, script), 'utf8');
      for (const [, specifier] of source.matchAll(imports)) {
        const target = path.join(path.dirname(script), specifier);
        // `catalyst new --mobile` lays `templates/mobile/application` out as `mobile/`
        const found = target.startsWith('mobile/')
          ? fs.existsSync(path.join(overlay, '../application', target.slice('mobile/'.length)))
          : [overlay, base].some((root) => fs.existsSync(path.join(root, target)));
        assert.ok(found, `${script} imports "${specifier}", which no template holds`);
      }
    }
  });

  it('holds the same files the packager produces from the sources', async () => {
    const produced = tempDir('packager-mobile-mirror-');
    await buildMobileMonorepo({ publishDir: produced, sourceRoot: REPO_ROOT });

    const list = (root) => fg.sync('**/*', { cwd: root, dot: true }).sort();
    assert.deepEqual(list(overlay), list(produced));
    for (const file of list(produced)) {
      assert.equal(
        fs.readFileSync(path.join(overlay, file), 'utf8'),
        fs.readFileSync(path.join(produced, file), 'utf8'),
        file,
      );
    }
  });
});
