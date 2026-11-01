import { expect } from 'chai';

import {
  PackageManifestError,
  type PackageManifestSource,
  parsePackageManifests,
} from '../../../src/generator/domain/package-manifest.js';

function source(
  name: string,
  content: Record<string, unknown> = {},
): PackageManifestSource {
  return {
    content: { label: name, name, ...content },
    file: `cliter/packages/${name}.yaml`,
  };
}

function errorOf(sources: PackageManifestSource[]): string {
  try {
    parsePackageManifests(sources);
  } catch (error) {
    expect(error).to.be.instanceOf(PackageManifestError);
    return (error as Error).message;
  }

  throw new Error('expected parsePackageManifests to throw');
}

describe('parsePackageManifests', () => {
  it('accepts a manifest declaring every contract field', () => {
    const manifests = parsePackageManifests([
      source('tools', { backend: { paths: ['src/@app/tools'] } }),
      source('queue-manager', {
        backend: {
          dependencies: { '@nestjs/bullmq': '11.0.4', bullmq: '5.58.0-beta.1' },
          paths: ['src/@app/queue-manager', 'src/@config/bullmq'],
        },
        env: { QUEUE_PREFIX: 'aurora' },
        frontend: {
          paths: ['src/app/domains/admin/bounded-contexts/queue-manager'],
        },
        requires: ['tools'],
      }),
    ]);

    expect(manifests.map((m) => m.name)).to.deep.equal([
      'tools',
      'queue-manager',
    ]);
    expect(manifests[1]).to.deep.equal({
      backend: {
        dependencies: { '@nestjs/bullmq': '11.0.4', bullmq: '5.58.0-beta.1' },
        paths: ['src/@app/queue-manager', 'src/@config/bullmq'],
      },
      env: { QUEUE_PREFIX: 'aurora' },
      frontend: {
        dependencies: {},
        paths: ['src/app/domains/admin/bounded-contexts/queue-manager'],
      },
      label: 'queue-manager',
      name: 'queue-manager',
      requires: ['tools'],
    });
  });

  it('defaults an undeclared half to no paths and no dependencies', () => {
    const [manifest] = parsePackageManifests([source('storage-account')]);

    expect(manifest.backend).to.deep.equal({ dependencies: {}, paths: [] });
    expect(manifest.frontend).to.deep.equal({ dependencies: {}, paths: [] });
    expect(manifest.requires).to.deep.equal([]);
    expect(manifest.env).to.deep.equal({});
  });

  it('rejects an npm dependency without an exact version, naming the manifest and the dependency', () => {
    const message = errorOf([
      source('queue-manager', {
        backend: { dependencies: { bullmq: '^6.5.1' } },
      }),
    ]);

    expect(message).to.include('cliter/packages/queue-manager.yaml');
    expect(message).to.include('backend.dependencies.bullmq');
    expect(message).to.include('^6.5.1');
  });

  it('rejects an unpinned frontend dependency (latest, range, missing patch)', () => {
    for (const version of ['latest', '~1.2.3', '1.2', '>=1.0.0', '']) {
      const message = errorOf([
        source('dashboard', {
          frontend: { dependencies: { echarts: version } },
        }),
      ]);

      expect(message, version).to.include('frontend.dependencies.echarts');
    }
  });

  it('rejects an unknown top-level field, naming the manifest and the field', () => {
    const message = errorOf([
      source('identity', { postInstall: 'pnpm build' }),
    ]);

    expect(message).to.include('cliter/packages/identity.yaml');
    expect(message).to.include('postInstall');
  });

  it('rejects an unknown field inside a half', () => {
    const message = errorOf([
      source('identity', { backend: { hooks: ['x'], paths: [] } }),
    ]);

    expect(message).to.include('cliter/packages/identity.yaml');
    expect(message).to.include('backend.hooks');
  });

  it('rejects devDependencies: a manifest declares only dependencies the scaffold does not ship', () => {
    const message = errorOf([
      source('x', { backend: { devDependencies: { '@types/x': '4.0.1' } } }),
    ]);

    expect(message)
      .to.include('cliter/packages/x.yaml')
      .and.to.include('backend.devDependencies');
  });

  it('rejects a requires entry naming no package, naming the manifest and the package', () => {
    const message = errorOf([
      source('identity'),
      source('reporting', { requires: ['identty'] }),
    ]);

    expect(message).to.include('cliter/packages/reporting.yaml');
    expect(message).to.include('requires');
    expect(message).to.include('identty');
  });

  it('rejects a requires version range', () => {
    const message = errorOf([
      source('identity'),
      source('reporting', { requires: ['identity@^2'] }),
    ]);

    expect(message).to.include('cliter/packages/reporting.yaml');
    expect(message).to.include('identity@^2');
  });

  it('rejects a requires cycle, naming every package of the cycle', () => {
    const message = errorOf([
      source('a', { requires: ['b'] }),
      source('b', { requires: ['c'] }),
      source('c', { requires: ['a'] }),
      source('d', { requires: ['a'] }),
    ]);

    expect(message).to.include('requires cycle');
    expect(message).to.match(/a -> b -> c -> a/);
  });

  it('rejects a package that requires itself', () => {
    const message = errorOf([source('a', { requires: ['a'] })]);

    expect(message).to.match(/requires cycle.*a -> a/);
  });

  it('rejects a missing or empty name and label', () => {
    const noName = errorOf([
      { content: { label: 'X' }, file: 'cliter/packages/x.yaml' },
    ]);
    const noLabel = errorOf([
      { content: { name: 'x' }, file: 'cliter/packages/x.yaml' },
    ]);

    expect(noName).to.include('cliter/packages/x.yaml').and.to.include('name');
    expect(noLabel)
      .to.include('cliter/packages/x.yaml')
      .and.to.include('label');
  });

  it('rejects a name that differs from the file it lives in', () => {
    const message = errorOf([
      { content: { label: 'X', name: 'y' }, file: 'cliter/packages/x.yaml' },
    ]);

    expect(message).to.include('cliter/packages/x.yaml').and.to.include('"y"');
  });

  it('rejects non-string copy paths and non-string env values', () => {
    const paths = errorOf([source('x', { backend: { paths: ['src/ok', 3] } })]);
    const env = errorOf([source('x', { env: { PORT: 3000 } })]);

    expect(paths).to.include('backend.paths');
    expect(env).to.include('env.PORT');
  });

  it('rejects a manifest that is not a mapping', () => {
    const message = errorOf([
      { content: ['a'], file: 'cliter/packages/x.yaml' },
    ]);

    expect(message).to.include('cliter/packages/x.yaml');
  });

  it('reports every error of every manifest in one message', () => {
    const message = errorOf([
      source('a', { postInstall: 'x' }),
      source('b', { backend: { dependencies: { bullmq: '^1.0.0' } } }),
    ]);

    expect(message)
      .to.include('cliter/packages/a.yaml')
      .and.to.include('cliter/packages/b.yaml');
  });
});
