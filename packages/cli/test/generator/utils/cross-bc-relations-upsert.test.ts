/**
 * `upsertCrossBcRelationEntry` — the merged-assembly-point sibling of
 * `upsertBcRelationsFile` (tasks.md group 3, design.md D1/D2 of
 * `generate-cross-bc-drizzle-relations`). Upserts ONE cross-BC relation
 * entry across TWO anchors in `@config/drizzle/aurora-drizzle-schema.ts`:
 *
 * 1. the property inside `crossBcRelations` (nested: owner module key, then
 *    relation label) — `crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({ ... }))`,
 * 2. the named union override property in `auroraDrizzleRelations` that
 *    extends the owner module's per-BC relations with the cross-BC set —
 *    `<ownerKey>: { ...<bc>Relations.<ownerKey>, relations: { ...own, ...cross } }`.
 *
 * Reused fixtures live only in THIS file (not the real backend file — see
 * the apply-session's hard constraints and `cross-bc-relations-assembly.test.ts`,
 * which covers task 1.3's characterisation of the same shape).
 */

import { expect } from 'chai';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { CrossBcRelationEntry } from '../../../src/generator/utils/relations-file.js';

import { upsertCrossBcRelationEntry } from '../../../src/generator/utils/relations-file.js';

const EMPTY_ASSEMBLY_FIXTURE = `import { hubRelations, hubSchema } from '@app/hub/hub.relations';
import { oAuthRelations, oAuthSchema } from '@app/o-auth/o-auth.relations';
import { iamRelations, iamSchema } from '@app/iam/iam.relations';
import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
  ...hubSchema,
  ...oAuthSchema,
  ...iamSchema,
};

const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
}));

export const auroraDrizzleRelations = {
  ...hubRelations,
  ...oAuthRelations,
  ...iamRelations,
};
`;

const ASSEMBLY_FIXTURE_WITH_EXISTING_ENTRY = `import { hubRelations, hubSchema } from '@app/hub/hub.relations';
import { oAuthRelations, oAuthSchema } from '@app/o-auth/o-auth.relations';
import { iamRelations, iamSchema } from '@app/iam/iam.relations';
import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
  ...hubSchema,
  ...oAuthSchema,
  ...iamSchema,
};

const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
  iamAccount: {
    client: r.one.oAuthClient({
      from: r.iamAccount.clientId,
      to: r.oAuthClient.id,
    }),
  },
}));

export const auroraDrizzleRelations = {
  ...hubRelations,
  ...oAuthRelations,
  ...iamRelations,
  iamAccount: {
    ...iamRelations.iamAccount,
    relations: {
      ...iamRelations.iamAccount.relations,
      ...crossBcRelations.iamAccount.relations,
    },
  },
};
`;

function makeSourceFile(content: string) {
  const project = new Project({
    manipulationSettings: {
      indentationText: IndentationText.TwoSpaces,
      newLineKind: NewLineKind.LineFeed,
      quoteKind: QuoteKind.Single,
      usePrefixAndSuffixTextForRename: false,
      useTrailingCommas: false,
    },
    useInMemoryFileSystem: true,
  });
  return project.createSourceFile('aurora-drizzle-schema.fixture.ts', content);
}

const HUB_APP_APPLICATION_ENTRY: CrossBcRelationEntry = {
  ownerBoundedContextCamelCase: 'hub',
  ownerKey: 'hubApp',
  relation: {
    expression: ['r.one.oAuthApplication({', '  from: r.hubApp.applicationId,', '  to: r.oAuthApplication.id,', '})'].join(
      '\n',
    ),
    label: 'application',
  },
};

describe('upsertCrossBcRelationEntry', () => {
  it('adds the property inside crossBcRelations AND the matching named union property in auroraDrizzleRelations (tasks.md 3.1/3.2)', () => {
    const sourceFile = makeSourceFile(EMPTY_ASSEMBLY_FIXTURE);

    const result = upsertCrossBcRelationEntry(sourceFile, HUB_APP_APPLICATION_ENTRY);

    expect(result.mutated).to.be.true;
    expect(result.warning).to.be.undefined;

    const written = sourceFile.getFullText();
    expect(written).to.match(/hubApp:\s*\{\s*\n\s*application:\s*r\.one\.oAuthApplication\(\{/);
    expect(written).to.contain('...hubRelations.hubApp,');
    expect(written).to.match(/relations:\s*\{\s*\n\s*\.\.\.hubRelations\.hubApp\.relations,\s*\n\s*\.\.\.crossBcRelations\.hubApp\.relations,/);
  });

  it('is idempotent — applying the same entry twice yields identical output (tasks.md 3.3)', () => {
    const sourceFile = makeSourceFile(EMPTY_ASSEMBLY_FIXTURE);

    upsertCrossBcRelationEntry(sourceFile, HUB_APP_APPLICATION_ENTRY);
    const once = sourceFile.getFullText();

    upsertCrossBcRelationEntry(sourceFile, HUB_APP_APPLICATION_ENTRY);
    const twice = sourceFile.getFullText();

    expect(twice).to.equal(once);
  });

  it('a different entry for a registered ownerKey/label replaces that property in place, leaving every other property untouched (tasks.md 3.3)', () => {
    const sourceFile = makeSourceFile(ASSEMBLY_FIXTURE_WITH_EXISTING_ENTRY);

    const replacement: CrossBcRelationEntry = {
      ownerBoundedContextCamelCase: 'iam',
      ownerKey: 'iamAccount',
      relation: {
        expression: ['r.one.oAuthClient({', '  from: r.iamAccount.clientId,', '  to: r.oAuthClient.uuid,', '})'].join(
          '\n',
        ),
        label: 'client',
      },
    };

    upsertCrossBcRelationEntry(sourceFile, replacement);
    const written = sourceFile.getFullText();

    expect((written.match(/client:\s*r\.one\.oAuthClient/g) ?? []).length).to.equal(1);
    expect(written).to.contain('to: r.oAuthClient.uuid,');
    expect(written).to.not.contain('to: r.oAuthClient.id,');
    // every other property (the schema/relations spreads, the import) is left alone
    expect(written).to.contain('...hubSchema');
    expect(written).to.contain('...oAuthSchema');
    expect(written).to.match(/import \{ hubRelations, hubSchema \} from '@app\/hub\/hub\.relations';/);
  });

  it('adding a SECOND entry for a DIFFERENT ownerKey does not remove the first entry (tasks.md 3.1 regression guard)', () => {
    const sourceFile = makeSourceFile(ASSEMBLY_FIXTURE_WITH_EXISTING_ENTRY);

    upsertCrossBcRelationEntry(sourceFile, HUB_APP_APPLICATION_ENTRY);
    const written = sourceFile.getFullText();

    // the pre-existing iamAccount.client entry survives untouched
    expect(written).to.contain('client: r.one.oAuthClient({');
    expect(written).to.contain('to: r.oAuthClient.id,');
    // the new hubApp.application entry is present
    expect(written).to.contain('application: r.one.oAuthApplication({');
  });

  it('the union override property preserves BOTH the module\'s own-BC relations and the cross-BC set — neither replaces the other (tasks.md 3.4)', () => {
    const sourceFile = makeSourceFile(EMPTY_ASSEMBLY_FIXTURE);

    upsertCrossBcRelationEntry(sourceFile, HUB_APP_APPLICATION_ENTRY);
    const written = sourceFile.getFullText();

    expect(written).to.contain('...hubRelations.hubApp.relations,');
    expect(written).to.contain('...crossBcRelations.hubApp.relations,');
  });

  it('is a reported no-op (never a clobber, never a throw) when crossBcRelations cannot be anchored (tasks.md 3.5)', () => {
    const sourceFile = makeSourceFile('export const auroraDrizzleRelations = {};\n');

    const result = upsertCrossBcRelationEntry(sourceFile, HUB_APP_APPLICATION_ENTRY);

    expect(result.mutated).to.be.false;
    expect(result.warning).to.match(/crossBcRelations/);
    expect(sourceFile.getFullText()).to.equal('export const auroraDrizzleRelations = {};\n');
  });

  it('is a reported no-op when auroraDrizzleRelations cannot be anchored (tasks.md 3.5)', () => {
    const sourceFile = makeSourceFile(
      'const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({}));\n',
    );

    const result = upsertCrossBcRelationEntry(sourceFile, HUB_APP_APPLICATION_ENTRY);

    expect(result.mutated).to.be.false;
    expect(result.warning).to.match(/auroraDrizzleRelations/);
  });

  it('is a reported no-op when the assembly file does not exist as a well-formed source (missing crossBcRelations declaration entirely)', () => {
    const sourceFile = makeSourceFile('// not an assembly file\n');

    const result = upsertCrossBcRelationEntry(sourceFile, HUB_APP_APPLICATION_ENTRY);

    expect(result.mutated).to.be.false;
    expect(result.warning).to.be.a('string');
  });
});
