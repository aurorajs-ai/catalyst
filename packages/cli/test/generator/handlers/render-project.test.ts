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
});
