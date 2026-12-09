import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  PackageJsonRenderError,
  renderPackageJson,
} from '../../../src/generator/domain/package-json-composition.js';
import {
  type PackageManifest,
  parsePackageManifests,
} from '../../../src/generator/domain/package-manifest.js';

const SCAFFOLD = `${JSON.stringify(
  {
    dependencies: { '@nestjs/common': '^12.0.0', zod: '^4.0.0' },
    devDependencies: { vitest: '^4.0.0' },
    name: 'aurora-back',
    scripts: { build: 'nest build' },
    version: '0.0.1',
  },
  null,
  2,
)}\n`;

function manifest(
  name: string,
  backend: Record<string, string>,
  frontend: Record<string, string> = {},
): PackageManifest[] {
  return parsePackageManifests([
    {
      content: { backend: { dependencies: backend }, frontend: { dependencies: frontend }, kind: 'framework', label: name, name },
      file: `blueprint/packages/${name}.yaml`,
    },
  ]);
}

function manifests(
  ...entries: [string, Record<string, string>][]
): PackageManifest[] {
  return parsePackageManifests(
    entries.map(([name, dependencies]) => ({
      content: { backend: { dependencies }, kind: 'framework', label: name, name },
      file: `blueprint/packages/${name}.yaml`,
    })),
  );
}

function errorOf(run: () => string): string {
  try {
    run();
  } catch (error) {
    expect(error).to.be.instanceOf(PackageJsonRenderError);

    return (error as Error).message;
  }

  throw new Error('expected renderPackageJson to throw');
}

describe('renderPackageJson', () => {
  it('returns the scaffold untouched for an empty set', () => {
    expect(renderPackageJson(SCAFFOLD, [], 'backend')).to.equal(SCAFFOLD);
  });

  it('adds the manifest dependencies to the scaffold ones with sorted keys and every other field untouched', () => {
    const rendered = renderPackageJson(
      SCAFFOLD,
      manifests(['queue-manager', { '@nestjs/bullmq': '12.0.0', bullmq: '6.5.1' }]),
      'backend',
    );

    expect(rendered).to.equal(`${JSON.stringify(
      {
        dependencies: {
          '@nestjs/bullmq': '12.0.0',
          '@nestjs/common': '^12.0.0',
          bullmq: '6.5.1',
          zod: '^4.0.0',
        },
        devDependencies: { vitest: '^4.0.0' },
        name: 'aurora-back',
        scripts: { build: 'nest build' },
        version: '0.0.1',
      },
      null,
      2,
    )}\n`);
  });

  it('keeps the scaffold field order and the formatting of the file', () => {
    const scaffold = '{\n  "name": "x",\n  "dependencies": {\n    "a": "1.0.0"\n  },\n  "version": "1.0.0"\n}\n';
    const rendered = renderPackageJson(scaffold, manifests(['p', { b: '2.0.0' }]), 'backend');

    expect(rendered).to.equal(
      '{\n  "name": "x",\n  "dependencies": {\n    "a": "1.0.0",\n    "b": "2.0.0"\n  },\n  "version": "1.0.0"\n}\n',
    );
  });

  it('reads only the dependencies of the requested half', () => {
    const set = manifest('storage', { sharp: '0.34.0' }, { echarts: '6.0.0' });

    expect(renderPackageJson(SCAFFOLD, set, 'backend')).to.include('"sharp"');
    expect(renderPackageJson(SCAFFOLD, set, 'backend')).to.not.include('echarts');
    expect(renderPackageJson(SCAFFOLD, set, 'frontend')).to.include('"echarts"');
    expect(renderPackageJson(SCAFFOLD, set, 'frontend')).to.not.include('sharp');
  });

  it('emits one entry for a package two manifests declare at the same version', () => {
    const rendered = renderPackageJson(
      SCAFFOLD,
      manifests(['a', { bullmq: '6.5.1' }], ['b', { bullmq: '6.5.1' }]),
      'backend',
    );

    expect(rendered.match(/"bullmq"/g)).to.have.lengthOf(1);
  });

  it('is independent of the manifest order', () => {
    const set = manifests(['a', { x: '1.0.0' }], ['b', { y: '2.0.0' }]);

    expect(renderPackageJson(SCAFFOLD, [...set].reverse(), 'backend')).to.equal(
      renderPackageJson(SCAFFOLD, set, 'backend'),
    );
  });

  it('rejects two manifests declaring the same package at different versions, naming both', () => {
    const message = errorOf(() =>
      renderPackageJson(
        SCAFFOLD,
        manifests(['a', { bullmq: '6.5.1' }], ['b', { bullmq: '6.5.2' }]),
        'backend',
      ),
    );

    expect(message)
      .to.include('bullmq')
      .and.to.include('6.5.1')
      .and.to.include('6.5.2')
      .and.to.include('blueprint/packages/a.yaml')
      .and.to.include('blueprint/packages/b.yaml');
  });

  it('rejects a manifest dependency the scaffold already ships, in dependencies or devDependencies', () => {
    const inDependencies = errorOf(() =>
      renderPackageJson(SCAFFOLD, manifests(['a', { zod: '4.0.0' }]), 'backend'),
    );
    const inDevDependencies = errorOf(() =>
      renderPackageJson(SCAFFOLD, manifests(['a', { vitest: '4.0.0' }]), 'backend'),
    );

    expect(inDependencies).to.include('blueprint/packages/a.yaml').and.to.include('zod');
    expect(inDevDependencies).to.include('blueprint/packages/a.yaml').and.to.include('vitest');
  });

  it('reports every problem in one error', () => {
    const message = errorOf(() =>
      renderPackageJson(
        SCAFFOLD,
        manifests(['a', { x: '1.0.0', zod: '4.0.0' }], ['b', { x: '2.0.0' }]),
        'backend',
      ),
    );

    expect(message).to.include('zod').and.to.include('"x"');
  });

  it('reproduces the published scaffold package.json byte for byte for an empty set', () => {
    for (const half of ['backend', 'frontend'] as const) {
      const file = fileURLToPath(
        new URL(`../../../src/templates/${half}/application/package.json`, import.meta.url),
      );
      const content = readFileSync(file, 'utf8');

      expect(renderPackageJson(content, [], half)).to.equal(content);
    }
  });
});
