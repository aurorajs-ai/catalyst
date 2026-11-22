/**
 * `resolveInstallPlan` and `formatInstallPlan`: the pure part of `catalyst add`. Resolution runs
 * before any git write, so every failure here is a failure that leaves the project untouched.
 */

import { expect } from 'chai';

import type { PackageManifest } from '../../../src/generator/domain/package-manifest.js';

import {
  formatInstallPlan,
  resolveInstallPlan,
} from '../../../src/generator/domain/package-install-plan.js';

function manifest(name: string, requires: string[] = []): PackageManifest {
  return {
    backend: {
      aggregates: {},
      bridges: { imports: [], providers: [] },
      dependencies: {},
      modules: [],
      paths: [],
      queues: [],
      relations: {},
    },
    env: {},
    frontend: {
      bindings: [],
      dependencies: {},
      navigation: { navMain: [], projects: [] },
      paths: [],
      routes: [],
      widgets: [],
    },
    kind: 'framework',
    label: name,
    name,
    requires,
  };
}

const CATALOG = [
  manifest('common', ['identity']),
  manifest('fiscal', ['identity', 'common']),
  manifest('identity', ['tools']),
  manifest('reporting', ['identity']),
  manifest('tools'),
];

describe('package install plan', () => {
  describe('resolveInstallPlan', () => {
  it('adds the requested package alone when it has no requirements', () => {
    const plan = resolveInstallPlan(CATALOG, [], 'tools');

    expect(plan.requested).to.equal('tools');
    expect(plan.requirements).to.deep.equal([]);
    expect(plan.added).to.deep.equal(['tools']);
    expect(plan.packages).to.deep.equal(['tools']);
  });

  it('resolves requirements transitively, requirements first and the requested package last', () => {
    const plan = resolveInstallPlan(CATALOG, [], 'fiscal');

    expect(plan.added).to.deep.equal(['tools', 'identity', 'common', 'fiscal']);
    expect(plan.requirements).to.deep.equal(['tools', 'identity', 'common']);
    expect(plan.packages).to.deep.equal(['common', 'fiscal', 'identity', 'tools']);
  });

  it('skips the packages the lockfile already lists', () => {
    const plan = resolveInstallPlan(CATALOG, ['identity', 'tools'], 'fiscal');

    expect(plan.added).to.deep.equal(['common', 'fiscal']);
    expect(plan.requirements).to.deep.equal(['common']);
    expect(plan.packages).to.deep.equal(['common', 'fiscal', 'identity', 'tools']);
  });

  it('adds nothing when the requested package is already installed', () => {
    const plan = resolveInstallPlan(CATALOG, ['identity', 'tools'], 'identity');

    expect(plan.added).to.deep.equal([]);
    expect(plan.requirements).to.deep.equal([]);
    expect(plan.packages).to.deep.equal(['identity', 'tools']);
  });

  it('fails on an unknown package naming the valid ones', () => {
    expect(() => resolveInstallPlan(CATALOG, [], 'nope')).to.throw(
      /Unknown package "nope".*common, fiscal, identity, reporting, tools/,
    );
  });

  it('fails when a requirement is not in the catalog, naming both packages', () => {
    const catalog = [manifest('alpha', ['ghost'])];

    expect(() => resolveInstallPlan(catalog, [], 'alpha')).to.throw(/"alpha".*"ghost"/);
  });

  it('fails when the lockfile lists a package the catalog does not ship', () => {
    expect(() => resolveInstallPlan(CATALOG, ['ghost'], 'tools')).to.throw(/"ghost"/);
  });

  it('fails on a requires cycle naming the packages involved', () => {
    const catalog = [manifest('alpha', ['beta']), manifest('beta', ['gamma']), manifest('gamma', ['alpha'])];

    expect(() => resolveInstallPlan(catalog, [], 'alpha')).to.throw(
      /cycle.*alpha.*beta.*gamma/,
    );
  });
});

  describe('formatInstallPlan', () => {
  it('lists the requirements, then the requested package', () => {
    const plan = resolveInstallPlan(CATALOG, ['tools'], 'fiscal');

    expect(formatInstallPlan(plan)).to.equal(
      ['Packages to add:', '  + identity (required)', '  + common (required)', '  + fiscal (requested)'].join(
        '\n',
      ),
    );
  });

  it('says there is nothing to add for an installed package', () => {
    const plan = resolveInstallPlan(CATALOG, ['identity', 'tools'], 'identity');

    expect(formatInstallPlan(plan)).to.equal('Nothing to add: "identity" is already installed.');
  });
});
});
