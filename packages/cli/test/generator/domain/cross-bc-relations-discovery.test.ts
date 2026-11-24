/**
 * `discoverDeclaredCrossBcRelations` — the project-wide scan the
 * bidirectional trigger needs (design.md D3, tasks.md group 5): every
 * declared cross-BC relation across EVERY `blueprint/<bc>/<module>.module.yaml`,
 * including a many-to-many property's OWN pivot module (a pivot's FK columns
 * are independently cross-BC-eligible, e.g. `hubAppAccount.account` ->
 * `iam/account` — mirrors how `addPivotReferences` registers a pivot's own
 * module entry separately from its parent's, `back.handler.ts`).
 *
 * A YAML declaration alone is NOT resolution evidence (that is
 * `isModuleGenerated`'s job, `module-resolution.ts`) — this function only
 * DISCOVERS candidates, it never decides whether they resolve.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { discoverDeclaredCrossBcRelations } from '../../../src/generator/domain/cross-bc-relations-discovery.js';

function writeYaml(
  blueprintDir: string,
  boundedContextName: string,
  moduleName: string,
  content: string,
): void {
  const dir = path.join(blueprintDir, boundedContextName);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, `${moduleName}.module.yaml`),
    content,
    'utf8',
  );
}

const HUB_APP_YAML = `version: 0.0.1
boundedContextName: hub
moduleName: app
moduleNames: apps
aggregateName: HubApp
hasOAuth: true
hasTenant: false
hasAuditing: true
description: probe
aggregateProperties:
  - name: id
    type: id
    primaryKey: true
    nullable: false
    description: id
  - name: applicationId
    type: id
    nullable: false
    description: fk
    relationship:
      type: one-to-one
      aggregateName: OAuthApplication
      modulePath: o-auth/application
      field: application
      avoidConstraint: true
  - name: accounts
    type: relationship
    nullable: true
    description: m2m
    relationship:
      type: many-to-many
      singularName: account
      aggregateName: IamAccount
      modulePath: iam/account
      avoidConstraint: true
      pivot:
        boundedContextName: hub
        moduleName: app-account
        moduleNames: apps-accounts
        aggregateName: HubAppAccount
        hasOAuth: true
        hasAuditing: false
        aggregateProperties:
          - name: appId
            type: id
            primaryKey: true
            nullable: false
            description: fk
            relationship:
              type: many-to-one
              aggregateName: HubApp
              modulePath: hub/app
              field: app
              avoidConstraint: true
          - name: accountId
            type: id
            primaryKey: true
            nullable: false
            description: fk
            relationship:
              type: many-to-one
              aggregateName: IamAccount
              modulePath: iam/account
              field: account
              avoidConstraint: true
`;

const IAM_TAG_YAML = `version: 0.0.1
boundedContextName: iam
moduleName: tag
moduleNames: tags
aggregateName: IamTag
hasOAuth: false
hasTenant: false
hasAuditing: false
description: probe, no relationships at all
aggregateProperties:
  - name: id
    type: id
    primaryKey: true
    nullable: false
    description: id
`;

describe('discoverDeclaredCrossBcRelations', () => {
  let cwd: string;
  let cleanup: () => void;

  beforeEach(() => {
    const root = fs.mkdtempSync(path.join(tmpdir(), 'cross-bc-discovery-'));
    cwd = root;
    cleanup = () => fs.rmSync(root, { force: true, recursive: true });
  });

  afterEach(() => cleanup());

  it('finds a cross-BC relation declared on the owning aggregate', () => {
    writeYaml(path.join(cwd, 'blueprint'), 'hub', 'app', HUB_APP_YAML);
    writeYaml(path.join(cwd, 'blueprint'), 'iam', 'tag', IAM_TAG_YAML);

    const discovered = discoverDeclaredCrossBcRelations(cwd);

    const application = discovered.find(
      (c) => c.relation.label === 'application',
    );
    expect(application, 'hubApp.application must be discovered').to.exist;
    expect(application!.ownerBoundedContextKebab).to.equal('hub');
    expect(application!.ownerModuleKebab).to.equal('app');
    expect(application!.targetBoundedContextKebab).to.equal('o-auth');
    expect(application!.targetModuleKebab).to.equal('application');
  });

  it('finds a cross-BC relation declared on a many-to-many pivot, attributed to the PIVOT module (not the parent)', () => {
    writeYaml(path.join(cwd, 'blueprint'), 'hub', 'app', HUB_APP_YAML);

    const discovered = discoverDeclaredCrossBcRelations(cwd);

    const account = discovered.find((c) => c.relation.label === 'account');
    expect(account, 'hubAppAccount.account must be discovered').to.exist;
    expect(account!.ownerBoundedContextKebab).to.equal('hub');
    expect(account!.ownerModuleKebab).to.equal('app-account');
    expect(account!.targetBoundedContextKebab).to.equal('iam');
    expect(account!.targetModuleKebab).to.equal('account');

    // the pivot's OTHER FK column, back to the parent aggregate, is ALSO
    // cross-BC from the pivot's own point of view? No — hub/app-account's
    // `appId` targets hub/app, the SAME bounded context as the pivot itself
    // (both declared boundedContextName: hub), so it must NOT be discovered.
    expect(discovered.find((c) => c.relation.label === 'app')).to.be.undefined;
  });

  it('the many-to-many navigation property itself (hubApp.accounts) is ALSO discovered, attributed to the PARENT module', () => {
    writeYaml(path.join(cwd, 'blueprint'), 'hub', 'app', HUB_APP_YAML);

    const discovered = discoverDeclaredCrossBcRelations(cwd);

    const accounts = discovered.find((c) => c.relation.label === 'accounts');
    expect(accounts, 'hubApp.accounts must be discovered').to.exist;
    expect(accounts!.ownerBoundedContextKebab).to.equal('hub');
    expect(accounts!.ownerModuleKebab).to.equal('app');
    expect(accounts!.targetBoundedContextKebab).to.equal('iam');
    expect(accounts!.targetModuleKebab).to.equal('account');
  });

  it('a module with no relationship properties at all contributes nothing', () => {
    writeYaml(path.join(cwd, 'blueprint'), 'iam', 'tag', IAM_TAG_YAML);

    expect(discoverDeclaredCrossBcRelations(cwd)).to.deep.equal([]);
  });

  it('returns an empty array when blueprint/ does not exist', () => {
    expect(
      discoverDeclaredCrossBcRelations(path.join(cwd, 'nonexistent')),
    ).to.deep.equal([]);
  });

  it('ignores non-YAML entries under a bounded-context directory (e.g. a .locks/ subdirectory)', () => {
    writeYaml(path.join(cwd, 'blueprint'), 'hub', 'app', HUB_APP_YAML);
    fs.mkdirSync(path.join(cwd, 'blueprint', 'hub', '.locks'), {
      recursive: true,
    });

    expect(() => discoverDeclaredCrossBcRelations(cwd)).to.not.throw();
  });

  it('skips a module definition that still has the old file name', () => {
    writeYaml(path.join(cwd, 'blueprint'), 'hub', 'app', HUB_APP_YAML);
    const oldName = path.join(cwd, 'blueprint', 'hub', 'stale.aurora.yaml');
    fs.writeFileSync(
      oldName,
      HUB_APP_YAML.replaceAll('moduleName: app', 'moduleName: stale'),
      'utf8',
    );

    const modules = new Set(
      discoverDeclaredCrossBcRelations(cwd).map((c) => c.ownerModuleKebab),
    );

    expect([...modules]).to.not.include('stale');
    expect(modules.size).to.be.greaterThan(0);
  });

  it('treats blueprint/packages/ as package manifests, not as a bounded context', () => {
    writeYaml(path.join(cwd, 'blueprint'), 'hub', 'app', HUB_APP_YAML);
    const packagesDir = path.join(cwd, 'blueprint', 'packages');
    fs.mkdirSync(packagesDir, { recursive: true });
    fs.writeFileSync(
      path.join(packagesDir, 'identity.yaml'),
      'name: identity\nlabel: Identity\n',
      'utf8',
    );
    // Even a file that looks like a schema must not be read from there.
    fs.writeFileSync(
      path.join(packagesDir, 'probe.module.yaml'),
      HUB_APP_YAML.replaceAll(
        'boundedContextName: hub',
        'boundedContextName: packages',
      ),
      'utf8',
    );

    const owners = new Set(
      discoverDeclaredCrossBcRelations(cwd).map(
        (c) => c.ownerBoundedContextKebab,
      ),
    );

    expect([...owners]).to.deep.equal(['hub']);
  });
});
