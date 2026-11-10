/** `renderProject` against the CLI's own templates: the real catalog, every package at once. */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';

import { loadTemplatePackageManifests } from '../../../src/generator/domain/package-manifest-loader.js';
import { getBaseTemplatesDir } from '../../../src/generator/engine/template-engine.js';
import { renderScaffold } from '../../../src/generator/handlers/monorepo.handler.js';
import { renderProject } from '../../../src/generator/handlers/render-project.js';

/** Every file under `root` keyed by relative path, with its content. */
function snapshot(root: string): Map<string, string> {
  const files = new Map<string, string>();
  const walk = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);

      if (entry.isDirectory()) walk(path);
      else files.set(relative(root, path), fs.readFileSync(path, 'utf8'));
    }
  };

  walk(root);

  return files;
}

/**
 * A templates directory that links every entry of the real one except `backend/manual/`, which is a
 * fixture: `tools` carries chapters plus both root files, `iam` only a `CONTEXT.md`. The test then
 * does not depend on which manuals the committed mirror holds.
 */
function templatesWithFixtureManual(templates: string, tempDir: string): string {
  const fixture = join(tempDir, 'templates');
  fs.mkdirSync(join(fixture, 'backend'), { recursive: true });

  for (const entry of fs.readdirSync(templates)) {
    if (entry !== 'backend') fs.symlinkSync(join(templates, entry), join(fixture, entry));
  }

  for (const entry of fs.readdirSync(join(templates, 'backend'))) {
    if (entry !== 'manual') fs.symlinkSync(join(templates, 'backend', entry), join(fixture, 'backend', entry));
  }

  const files: Record<string, string> = {
    'iam/CONTEXT.md': '# Iam\n',
    'tools/CONTEXT.md': '# Tools\n',
    'tools/en/key-value.md': 'kv\n',
    'tools/es/key-value.md': 'clave-valor\n',
    'tools/processes.yaml': 'processes: []\n',
    'tools/actions.yaml': '- id: create-key-value\n',
  };

  for (const [relativePath, content] of Object.entries(files)) {
    const target = join(fixture, 'backend', 'manual', relativePath);
    fs.mkdirSync(dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }

  return fixture;
}

describe('renderProject', () => {
  let tempDir: string;
  const templates = getBaseTemplatesDir();
  const project = (...segments: string[]): string => join(tempDir, 'project', ...segments);

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-render-project-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('renders the bare scaffold byte for byte when the package set is empty', () => {
    renderScaffold(templates, join(tempDir, 'scaffold'), '2.1.0');
    renderProject(templates, join(tempDir, 'project'), '2.1.0', []);

    expect(snapshot(join(tempDir, 'project'))).to.deep.equal(snapshot(join(tempDir, 'scaffold')));
  });

  it('renders the whole catalog twice into identical trees, lockfile listing every package', () => {
    const catalog = loadTemplatePackageManifests(templates);

    renderProject(templates, join(tempDir, 'first'), '2.1.0', catalog);
    renderProject(templates, join(tempDir, 'second'), '2.1.0', catalog);

    const first = snapshot(join(tempDir, 'first'));

    expect(first).to.deep.equal(snapshot(join(tempDir, 'second')));
    expect(first.get('aurora.lock.yaml')).to.contain('- identity').and.to.contain('- tools');
    expect(first.has('backend/package.yaml')).to.equal(false);
    expect(first.has('frontend/package.yaml')).to.equal(false);
  });

  describe('manual sidecar', () => {
    it('copies processes.yaml and CONTEXT.md into cliter/<bc>/, not into manual/', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', catalog);

      expect(fs.readFileSync(project('cliter', 'tools', 'processes.yaml'), 'utf8')).to.equal('processes: []\n');
      expect(fs.readFileSync(project('cliter', 'tools', 'CONTEXT.md'), 'utf8')).to.equal('# Tools\n');
      expect(fs.existsSync(project('cliter', 'tools', 'manual', 'processes.yaml'))).to.equal(false);
      expect(fs.existsSync(project('cliter', 'tools', 'manual', 'CONTEXT.md'))).to.equal(false);
    });

    it('copies actions.yaml into cliter/<bc>/, not into manual/', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', catalog);

      expect(fs.readFileSync(project('cliter', 'tools', 'actions.yaml'), 'utf8')).to.equal('- id: create-key-value\n');
      expect(fs.existsSync(project('cliter', 'tools', 'manual', 'actions.yaml'))).to.equal(false);
    });

    it('copies the chapters into cliter/<bc>/manual/, language folders included, beside the catalog', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', catalog);

      expect(fs.readFileSync(project('cliter', 'tools', 'manual', 'en', 'key-value.md'), 'utf8')).to.equal('kv\n');
      expect(fs.readFileSync(project('cliter', 'tools', 'manual', 'es', 'key-value.md'), 'utf8')).to.equal(
        'clave-valor\n',
      );
      expect(fs.existsSync(project('cliter', 'tools', 'processes.yaml'))).to.equal(true);
    });

    it('installs a bounded context that ships only CONTEXT.md, with no manual/ folder', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', catalog);

      expect(fs.readFileSync(project('cliter', 'iam', 'CONTEXT.md'), 'utf8')).to.equal('# Iam\n');
      expect(fs.existsSync(project('cliter', 'iam', 'manual'))).to.equal(false);
      expect(fs.existsSync(project('cliter', 'iam', 'processes.yaml'))).to.equal(false);
    });

    it('copies the sidecars of the rendered packages only, not of the rest of the catalog', () => {
      const catalog = loadTemplatePackageManifests(templates).filter(({ name }) => name === 'tools');

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', catalog);

      expect(fs.existsSync(project('cliter', 'tools', 'CONTEXT.md'))).to.equal(true);
      expect(fs.existsSync(project('cliter', 'iam'))).to.equal(false);
    });
  });
});
