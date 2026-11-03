/** `renderProject` against the CLI's own templates: the real catalog, every package at once. */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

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
 * A templates directory that links every entry of the real one except `backend/`, which is
 * relinked entry by entry so a fixture `processes/` sidecar (the catalog ships none yet) sits
 * beside the real ones.
 */
function templatesWithFixtureProcesses(templates: string, tempDir: string): string {
  const fixture = join(tempDir, 'templates');
  fs.mkdirSync(join(fixture, 'backend'), { recursive: true });

  for (const entry of fs.readdirSync(templates)) {
    if (entry !== 'backend') fs.symlinkSync(join(templates, entry), join(fixture, entry));
  }

  for (const entry of fs.readdirSync(join(templates, 'backend'))) {
    fs.symlinkSync(join(templates, 'backend', entry), join(fixture, 'backend', entry));
  }

  fs.mkdirSync(join(fixture, 'backend', 'processes', 'tools'), { recursive: true });
  fs.writeFileSync(join(fixture, 'backend', 'processes', 'tools', 'processes.yaml'), 'processes: []\n');

  return fixture;
}

describe('renderProject', () => {
  let tempDir: string;
  const templates = getBaseTemplatesDir();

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

  describe('single-file sidecars', () => {
    it('copies the CONTEXT.md of every owned bounded context to cliter/<bc>/CONTEXT.md', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templates, join(tempDir, 'project'), '2.1.0', catalog);

      for (const boundedContext of ['iam', 'o-auth', 'tools']) {
        expect(
          fs.readFileSync(join(tempDir, 'project', 'cliter', boundedContext, 'CONTEXT.md'), 'utf8'),
        ).to.equal(fs.readFileSync(join(templates, 'backend', 'context', boundedContext, 'CONTEXT.md'), 'utf8'));
      }
    });

    it('copies a processes.yaml sidecar to cliter/<bc>/processes.yaml, only for the owning package', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templatesWithFixtureProcesses(templates, tempDir), join(tempDir, 'project'), '2.1.0', catalog);

      expect(fs.readFileSync(join(tempDir, 'project', 'cliter', 'tools', 'processes.yaml'), 'utf8')).to.equal(
        'processes: []\n',
      );
      expect(fs.existsSync(join(tempDir, 'project', 'cliter', 'iam', 'processes.yaml'))).to.equal(false);
    });

    it('copies the sidecars of the rendered packages only, not of the rest of the catalog', () => {
      const catalog = loadTemplatePackageManifests(templates).filter(({ name }) => name === 'tools');

      renderProject(templatesWithFixtureProcesses(templates, tempDir), join(tempDir, 'project'), '2.1.0', catalog);

      expect(fs.existsSync(join(tempDir, 'project', 'cliter', 'tools', 'CONTEXT.md'))).to.equal(true);
      expect(fs.existsSync(join(tempDir, 'project', 'cliter', 'iam'))).to.equal(false);
    });
  });
});
