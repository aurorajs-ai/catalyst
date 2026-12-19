/**
 * `upsertCrossBcRelationEntry` — a project module's cross-BC relation lands in the developer-owned
 * `project.composition.ts` (standardize-bc-packaging-and-install, D17), never in a generated file:
 *
 * 1. `projectCrossBcRelations = defineRelationsPart({ ...projectDrizzleSchema, ...<target>Schema },
 *    (r) => ({ <ownerKey>: { <label>: ... } }))`, created before `projectDrizzleRelations` when absent;
 * 2. the owner's override in `projectDrizzleRelations`:
 *    `<ownerKey>: { ...<bc>Relations.<ownerKey>, relations: { ...own, ...projectCrossBcRelations.<ownerKey>.relations } }`.
 */

import { expect } from 'chai';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { CrossBcRelationEntry } from '../../../src/generator/utils/relations-file.ts';

import { upsertCrossBcRelationEntry } from '../../../src/generator/utils/relations-file.ts';

const PROJECT_FIXTURE = `import { salesRelations, salesSchema } from '@app/sales/sales.relations.js';

export const projectDrizzleSchema = {
  ...salesSchema,
};

export const projectDrizzleRelations = {
  ...salesRelations,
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
  return project.createSourceFile('project.composition.ts', content);
}

function entry(label: string, expression: string, targetBoundedContextKebab = 'iam'): CrossBcRelationEntry {
  return {
    ownerBoundedContextCamelCase: 'sales',
    ownerKey: 'salesOrder',
    relation: { expression, isCrossBc: true, label },
    targetBoundedContextKebab,
  };
}

const ACCOUNT = entry(
  'account',
  ['r.one.iamAccount({', '  from: r.salesOrder.accountId,', '  to: r.iamAccount.id,', '})'].join('\n'),
);
const TENANT = entry(
  'tenant',
  ['r.one.iamTenant({', '  from: r.salesOrder.tenantId,', '  to: r.iamTenant.id,', '})'].join('\n'),
);

describe('upsertCrossBcRelationEntry (project.composition.ts)', () => {
  it('cites the active harness rule HR-BRIDGES-004 above projectCrossBcRelations, never a derogated one', () => {
    const sourceFile = makeSourceFile(PROJECT_FIXTURE);

    upsertCrossBcRelationEntry(sourceFile, ACCOUNT);

    const written = sourceFile.getFullText();
    expect(written).to.contain('(HR-BRIDGES-004)');
    expect(written).to.not.contain('HR-BRIDGES-003');
  });

  it('creates projectCrossBcRelations over the project schema plus the target bounded context, before projectDrizzleRelations', () => {
    const sourceFile = makeSourceFile(PROJECT_FIXTURE);

    const result = upsertCrossBcRelationEntry(sourceFile, ACCOUNT);

    expect(result).to.deep.equal({ mutated: true });
    const written = sourceFile.getFullText();
    expect(written).to.contain("import { defineRelationsPart } from 'drizzle-orm';");
    expect(written).to.contain("import { iamSchema } from '@app/iam/iam.relations.js';");
    expect(written).to.match(
      /const projectCrossBcRelations = defineRelationsPart\(\{\s*\.\.\.projectDrizzleSchema,\s*\.\.\.iamSchema,?\s*\}, \(r\) => \(\{\s*salesOrder: \{\s*account: r\.one\.iamAccount\(\{/,
    );
    expect(written.indexOf('const projectCrossBcRelations')).to.be.greaterThan(
      written.indexOf('export const projectDrizzleSchema'),
    );
    expect(written.indexOf('const projectCrossBcRelations')).to.be.lessThan(
      written.indexOf('export const projectDrizzleRelations'),
    );
  });

  it('overrides the owner in projectDrizzleRelations with its own relations plus the cross-BC set', () => {
    const sourceFile = makeSourceFile(PROJECT_FIXTURE);

    upsertCrossBcRelationEntry(sourceFile, ACCOUNT);

    expect(sourceFile.getFullText()).to.match(
      /salesOrder: \{\s*\.\.\.salesRelations\.salesOrder,\s*relations: \{\s*\.\.\.salesRelations\.salesOrder\.relations,\s*\.\.\.projectCrossBcRelations\.salesOrder\.relations,/,
    );
  });

  it('is idempotent', () => {
    const sourceFile = makeSourceFile(PROJECT_FIXTURE);

    upsertCrossBcRelationEntry(sourceFile, ACCOUNT);
    const once = sourceFile.getFullText();
    upsertCrossBcRelationEntry(sourceFile, ACCOUNT);

    expect(sourceFile.getFullText()).to.equal(once);
  });

  it('a second label of the same owner joins its block, and either order gives the same file', () => {
    const forward = makeSourceFile(PROJECT_FIXTURE);
    upsertCrossBcRelationEntry(forward, ACCOUNT);
    upsertCrossBcRelationEntry(forward, TENANT);

    const backward = makeSourceFile(PROJECT_FIXTURE);
    upsertCrossBcRelationEntry(backward, TENANT);
    upsertCrossBcRelationEntry(backward, ACCOUNT);

    const written = forward.getFullText();
    expect(written).to.equal(backward.getFullText());
    expect(written.match(/const projectCrossBcRelations/g)).to.have.lengthOf(1);
    expect(written.match(/\.\.\.iamSchema/g)).to.have.lengthOf(1);
    expect(written.match(/salesOrder: \{\s*\.\.\.salesRelations/g)).to.have.lengthOf(1);
    expect(written).to.contain('account: r.one.iamAccount(');
    expect(written).to.contain('tenant: r.one.iamTenant(');
  });

  it('does not spread a target bounded context that projectDrizzleSchema already holds', () => {
    const sourceFile = makeSourceFile(PROJECT_FIXTURE);

    upsertCrossBcRelationEntry(
      sourceFile,
      entry('order', 'r.one.salesOrder({ from: r.salesOrder.parentId, to: r.salesOrder.id })', 'sales'),
    );

    expect(sourceFile.getFullText()).to.contain('defineRelationsPart({ ...projectDrizzleSchema }, (r)');
  });

  it('is a reported no-op when projectDrizzleRelations is not an inline object literal', () => {
    const content = 'export const projectDrizzleSchema = {};\nexport const projectDrizzleRelations = build();\n';
    const sourceFile = makeSourceFile(content);

    const result = upsertCrossBcRelationEntry(sourceFile, ACCOUNT);

    expect(result.mutated).to.equal(false);
    expect(result.warning).to.match(/projectDrizzleRelations/);
    expect(sourceFile.getFullText()).to.equal(content);
  });

  it('is a reported no-op when projectCrossBcRelations exists but is not a defineRelationsPart call', () => {
    const content = `export const projectDrizzleSchema = {};
const projectCrossBcRelations = {};
export const projectDrizzleRelations = {};
`;
    const sourceFile = makeSourceFile(content);

    const result = upsertCrossBcRelationEntry(sourceFile, ACCOUNT);

    expect(result.mutated).to.equal(false);
    expect(result.warning).to.match(/projectCrossBcRelations/);
    expect(sourceFile.getFullText()).to.equal(content);
  });
});
