/**
 * `CodeWriter.resolveAndUpsertCrossBcRelations` — the resolution gate and
 * skip reporting (tasks.md group 4, design.md D3 "Resolution test").
 * Resolution is decided against BOTH endpoints' generated backend modules
 * (`isModuleGenerated`) — owner gate first, then target — never against a
 * YAML under `blueprint/`. Order matters when reading these tests: a case named
 * for the target gate must mark the OWNER generated, or the owner gate
 * short-circuits and the assertion never reaches what it claims. This suite
 * builds candidates by hand (mirroring `cross-bc-relations-upsert.test.ts`'s
 * fixtures) rather than scanning `blueprint/`, since the SCANNING side
 * (`discoverDeclaredCrossBcRelations`) is tasks.md group 5's concern.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { format } from 'node:util';

import type { PackageOwnedBoundedContexts } from '../../../../src/generator/domain/bounded-context-ownership.js';
import type { PackageManifest } from '../../../../src/generator/domain/package-manifest.js';
import type { CrossBcRelationCandidate } from '../../../../src/generator/domain/relations-builder.js';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

interface Sandbox {
  cleanup: () => void;
  logs: string[];
  root: string;
  srcDir: string;
}

// The developer-owned composition file: `hub` is a project bounded context here.
const PROJECT_SKELETON = `import { hubRelations, hubSchema } from '@app/hub/hub.relations.js';

export const projectDrizzleSchema = {
  ...hubSchema,
};

export const projectDrizzleRelations = {
  ...hubRelations,
};
`;

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-cross-bc-'));
  const srcDir = path.join(root, 'src');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
      },
    }),
    'utf8',
  );

  fs.writeFileSync(path.join(srcDir, 'project.composition.ts'), PROJECT_SKELETON, 'utf8');

  const logs: string[] = [];
  const originalCwd = process.cwd();
  process.chdir(root);

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(root, { force: true, recursive: true });
    },
    logs,
    root,
    srcDir,
  };
}

function makeCodeWriter(
  sandbox: Sandbox,
  packageOwnedBoundedContexts: PackageOwnedBoundedContexts = new Map(),
): CodeWriter {
  return new CodeWriter({
    aggregateName: 'HubApp',
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'hub',
    hasI18n: false,
    logger: { log: (message: string, ...args: unknown[]) => sandbox.logs.push(format(message, ...args)) },
    moduleName: 'app',
    moduleNames: 'apps',
    packageOwnedBoundedContexts,
    srcDirectory: path.relative(process.cwd(), sandbox.srcDir),
  });
}

function markModuleGenerated(sandbox: Sandbox, boundedContextKebab: string, moduleKebab: string): void {
  const moduleDir = path.join(sandbox.srcDir, '@app', boundedContextKebab, moduleKebab);
  fs.mkdirSync(moduleDir, { recursive: true });
  fs.writeFileSync(path.join(moduleDir, 'index.ts'), 'export {};\n', 'utf8');
}

const HUB_APP_TO_OAUTH_APPLICATION: CrossBcRelationCandidate = {
  ownerBoundedContextCamelCase: 'hub',
  ownerBoundedContextKebab: 'hub',
  ownerKey: 'hubApp',
  ownerModuleKebab: 'app',
  relation: {
    expression: ['r.one.oAuthApplication({', '  from: r.hubApp.applicationId,', '  to: r.oAuthApplication.id,', '})'].join(
      '\n',
    ),
    isCrossBc: true,
    label: 'application',
  },
  targetBoundedContextKebab: 'o-auth',
  targetModuleKebab: 'application',
};

describe('CodeWriter.resolveAndUpsertCrossBcRelations', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it('an unresolvable target produces NO entry AND reports the skip, naming the relation and the target (tasks.md 4.1/4.2)', async () => {
    // The OWNER must be generated for this test to reach the gate it is named
    // for: the owner gate runs FIRST and short-circuits. Without this line the
    // suite reported the owner skip while asserting fields it read straight
    // off the input candidate — it stayed green with the target gate deleted.
    markModuleGenerated(sandbox, 'hub', 'app');
    const writer = makeCodeWriter(sandbox);

    const summary = await writer.resolveAndUpsertCrossBcRelations([HUB_APP_TO_OAUTH_APPLICATION]);

    expect(summary.written).to.equal(0);
    expect(summary.skipped).to.have.lengthOf(1);
    expect(summary.skipped[0].targetBoundedContextKebab).to.equal('o-auth');
    expect(summary.skipped[0].targetModuleKebab).to.equal('application');

    // The reason is what proves WHICH gate fired — the only assertion here
    // that the input candidate cannot satisfy on its own.
    const skipLine = sandbox.logs.find((line) => line.includes('CROSS-BC RELATION'));
    expect(skipLine, 'a skip line must name the target that did not resolve').to.exist;
    expect(skipLine).to.contain('target module not generated yet');

    const written = fs.readFileSync(
      path.join(sandbox.srcDir, 'project.composition.ts'),
      'utf8',
    );
    expect(written).to.not.contain('oAuthApplication');
    expect(written).to.equal(PROJECT_SKELETON);
  });

  it('an unresolvable OWNER produces NO entry AND reports the skip — a pair needs BOTH sides generated', async () => {
    // Measured against the real repository by the spec conformity gate: `iam/account` has 16
    // reverse candidates, and three of them are owned by a bounded context with no generated
    // module at all (`support/comment`, `support/issue`, `whatsapp/message`). Gating only the
    // TARGET wrote `supportComment: { ...supportRelations.supportComment }` into the assembly
    // file — `supportRelations` is an undefined identifier and `supportComment` is not a key of
    // `auroraDrizzleSchema` — so the backend stopped compiling and stopped booting. The owner
    // half of the pair needs exactly the evidence the target half already needed.
    markModuleGenerated(sandbox, 'o-auth', 'application');
    const writer = makeCodeWriter(sandbox);

    const summary = await writer.resolveAndUpsertCrossBcRelations([HUB_APP_TO_OAUTH_APPLICATION]);

    expect(summary.written).to.equal(0);
    expect(summary.skipped).to.have.lengthOf(1);
    expect(summary.skipped[0].ownerBoundedContextKebab).to.equal('hub');
    expect(summary.skipped[0].ownerModuleKebab).to.equal('app');

    const written = fs.readFileSync(
      path.join(sandbox.srcDir, 'project.composition.ts'),
      'utf8',
    );
    expect(written).to.equal(PROJECT_SKELETON);

    const skipLine = sandbox.logs.find((line) => line.includes('CROSS-BC RELATION'));
    expect(skipLine, 'a skip line must name the owner that did not resolve').to.exist;
    expect(skipLine).to.contain('hub/app');
    expect(skipLine).to.contain('owner module not generated yet');
  });

  it('a resolvable pair produces the entry AND no skip (tasks.md 4.2)', async () => {
    // BOTH endpoints, not just the target: the fixture used to mark only `o-auth/application`,
    // which is what let the missing owner gate pass unnoticed.
    markModuleGenerated(sandbox, 'hub', 'app');
    markModuleGenerated(sandbox, 'o-auth', 'application');
    const writer = makeCodeWriter(sandbox);

    const summary = await writer.resolveAndUpsertCrossBcRelations([HUB_APP_TO_OAUTH_APPLICATION]);

    expect(summary.written).to.equal(1);
    expect(summary.skipped).to.deep.equal([]);

    const written = fs.readFileSync(
      path.join(sandbox.srcDir, 'project.composition.ts'),
      'utf8',
    );
    expect(written).to.match(/hubApp:\s*\{\s*\n\s*application:\s*r\.one\.oAuthApplication\(\{/);
  });

  it('a run containing BOTH a resolvable and an unresolvable candidate completes and writes only the resolvable one (tasks.md 4.3)', async () => {
    markModuleGenerated(sandbox, 'hub', 'app');
    markModuleGenerated(sandbox, 'o-auth', 'application');
    const writer = makeCodeWriter(sandbox);

    const unresolvable: CrossBcRelationCandidate = {
      ownerBoundedContextCamelCase: 'hub',
      ownerBoundedContextKebab: 'hub',
      ownerKey: 'hubApp',
      ownerModuleKebab: 'app',
      relation: {
        expression: ['r.many.iamAccount({', '  from: r.hubApp.id.through(r.hubAppAccount.appId),', '  to: r.iamAccount.id.through(r.hubAppAccount.accountId),', '})'].join(
          '\n',
        ),
        isCrossBc: true,
        label: 'accounts',
      },
      targetBoundedContextKebab: 'iam',
      targetModuleKebab: 'account',
    };

    let thrown: unknown;
    let summary: Awaited<ReturnType<typeof writer.resolveAndUpsertCrossBcRelations>> | undefined;
    try {
      summary = await writer.resolveAndUpsertCrossBcRelations([HUB_APP_TO_OAUTH_APPLICATION, unresolvable]);
    } catch (error) {
      thrown = error;
    }

    expect(thrown, 'must not throw — a partially-unresolvable run is a normal intermediate state').to.be.undefined;
    expect(summary!.written).to.equal(1);
    expect(summary!.skipped).to.have.lengthOf(1);
    expect(summary!.skipped[0].targetModuleKebab).to.equal('account');

    const written = fs.readFileSync(
      path.join(sandbox.srcDir, 'project.composition.ts'),
      'utf8',
    );
    expect(written).to.contain('oAuthApplication');
    expect(written).to.not.contain('iamAccount');
  });

  it('the skip line reaches the operator, naming BOTH sides of the pair (tasks.md 4.4)', async () => {
    // Owner generated on purpose: this asserts the TARGET-gate skip line, and
    // the owner gate short-circuits ahead of it.
    markModuleGenerated(sandbox, 'hub', 'app');
    const writer = makeCodeWriter(sandbox);

    await writer.resolveAndUpsertCrossBcRelations([HUB_APP_TO_OAUTH_APPLICATION]);

    const skipLine = sandbox.logs.find((line) => line.includes('CROSS-BC RELATION'));
    expect(skipLine, 'a skip line must be logged').to.exist;
    expect(skipLine).to.contain('hub/app');
    expect(skipLine).to.contain('application');
    expect(skipLine).to.contain('o-auth/application');
    expect(skipLine).to.contain('target module not generated yet');
  });

  it('skips a pair whose owner is package-owned, naming the package, and leaves the project file alone (D17)', async () => {
    markModuleGenerated(sandbox, 'hub', 'app');
    markModuleGenerated(sandbox, 'o-auth', 'application');
    const writer = makeCodeWriter(sandbox, new Map([['hub', { name: 'hub' } as PackageManifest]]));

    const summary = await writer.resolveAndUpsertCrossBcRelations([HUB_APP_TO_OAUTH_APPLICATION]);

    expect(summary.written).to.equal(0);
    expect(summary.skipped).to.have.lengthOf(1);
    expect(fs.readFileSync(path.join(sandbox.srcDir, 'project.composition.ts'), 'utf8')).to.equal(PROJECT_SKELETON);
    const skipLine = sandbox.logs.find((line) => line.includes('CROSS-BC RELATION'));
    expect(skipLine).to.contain('package "hub"');
  });

  it('is a no-op when given no candidates', async () => {
    const writer = makeCodeWriter(sandbox);

    const summary = await writer.resolveAndUpsertCrossBcRelations([]);

    expect(summary).to.deep.equal({ skipped: [], written: 0 });
  });
});
