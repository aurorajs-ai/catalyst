import { expect } from 'chai';

import type { PackageManifest } from '../../../src/generator/domain/package-manifest.ts';

import { packagesWithChangedBackend } from '../../../src/generator/domain/package-rendering-change.ts';

const manifest = (name: string, paths: string[]): PackageManifest =>
  ({ backend: { paths }, name }) as PackageManifest;

describe('packagesWithChangedBackend', () => {
  const manifests = [
    manifest('alpha', ['src/@app/alpha', 'src/database/migrations/0001_a.sql']),
    manifest('alphabet', ['src/@app/alphabet']),
    manifest('front-only', []),
  ];

  it('lists the packages with a changed file under one of their backend copy paths, in set order', () => {
    expect(
      packagesWithChangedBackend(manifests, [
        'backend/src/@app/alphabet/x.ts',
        'backend/src/database/migrations/0001_a.sql',
      ]),
    ).to.deep.equal(['alpha', 'alphabet']);
  });

  it('matches a directory by prefix with its separator, never by a shared name stem', () => {
    expect(packagesWithChangedBackend(manifests, ['backend/src/@app/alphabet/x.ts'])).to.deep.equal([
      'alphabet',
    ]);
  });

  it('ignores files outside every copy path and the frontend', () => {
    expect(
      packagesWithChangedBackend(manifests, ['backend/src/app.module.ts', 'frontend/src/@app/alpha/a.ts']),
    ).to.deep.equal([]);
  });
});
