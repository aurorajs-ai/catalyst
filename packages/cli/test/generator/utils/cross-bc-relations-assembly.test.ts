/**
 * Characterisation (task 1.3) of the merged Drizzle assembly point
 * `backend/src/@config/drizzle/aurora-drizzle-schema.ts` (design.md D1/D2,
 * tasks.md group 3 of `generate-cross-bc-drizzle-relations`), asserted
 * THROUGH the production upsert rather than re-derived here.
 *
 * Why it reads this way. It used to parse the fixture below with its own
 * inline ts-morph anchor resolution and import NOTHING from `src/`: breaking
 * `getCrossBcRelationsObjectLiteral`, `getAuroraDrizzleRelationsObjectLiteral`
 * or `upsertCrossBcRelationEntry` left it green while its header advertised
 * "implementation coverage (group 3)". It guarded only its own copy of the
 * algorithm. It now feeds the characterised fixture to
 * `upsertCrossBcRelationEntry` and asserts the production anchors resolve
 * against it — which is the claim the characterisation was always making.
 *
 * It is not a duplicate of `cross-bc-relations-upsert.test.ts`: that suite's
 * fixtures start EMPTY or carry an entry for a DIFFERENT owner, so neither
 * covers the case this one does — a second relation label landing inside an
 * owner block that is ALREADY registered in both anchors, which is the exact
 * shape the real file is in for `hubApp` (`application` + `accounts`).
 *
 * Per the apply-session's hard constraints this file still never reads or
 * edits the REAL `aurora-drizzle-schema.ts` — the fixture reproduces the two
 * structures the upsert must anchor, verified against the real file's shape
 * at the time this change was authored (`crossBcRelations` built with
 * `defineRelationsPart`, and the named union override properties — e.g.
 * `hubApp: { ...hubRelations.hubApp, relations: { ...own, ...cross } }` —
 * following the leading spreads in `auroraDrizzleRelations`).
 */

import { expect } from 'chai';
import { IndentationText, Node, Project, QuoteKind, SyntaxKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { CrossBcRelationEntry } from '../../../src/generator/utils/relations-file.js';

import { upsertCrossBcRelationEntry } from '../../../src/generator/utils/relations-file.js';

const ASSEMBLY_FIXTURE = `import { hubRelations, hubSchema } from '@app/hub/hub.relations';
import { oAuthRelations, oAuthSchema } from '@app/o-auth/o-auth.relations';
import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
  ...hubSchema,
  ...oAuthSchema,
};

const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
  hubApp: {
    application: r.one.oAuthApplication({
      from: r.hubApp.applicationId,
      to: r.oAuthApplication.id,
    }),
  },
}));

export const auroraDrizzleRelations = {
  ...hubRelations,
  ...oAuthRelations,
  hubApp: {
    ...hubRelations.hubApp,
    relations: {
      ...hubRelations.hubApp.relations,
      ...crossBcRelations.hubApp.relations,
    },
  },
};
`;

// Mirrors code-writer.ts's own ts-morph Project manipulationSettings (single
// quotes, 2-space indent) — representative, not load-bearing (Prettier
// normalizes the real on-disk file).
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

/**
 * A SECOND relation on the already-registered `hubApp` owner — the real
 * `hub.app.accounts` many-to-many, which in the live file sits beside
 * `application` inside the same `crossBcRelations.hubApp` block.
 */
const HUB_APP_ACCOUNTS_ENTRY: CrossBcRelationEntry = {
  ownerBoundedContextCamelCase: 'hub',
  ownerKey: 'hubApp',
  relation: {
    expression: [
      'r.many.iamAccount({',
      '  from: r.hubApp.id.through(r.hubAppAccount.appId),',
      '  to: r.iamAccount.id.through(r.hubAppAccount.accountId),',
      '})',
    ].join('\n'),
    label: 'accounts',
  },
};

describe('aurora-drizzle-schema.ts assembly shape — characterisation (tasks.md 1.3)', () => {
  it('the production upsert anchors the `defineRelationsPart(auroraDrizzleSchema, (r) => ({ ... }))` const and adds beside the owner\'s existing relation', () => {
    const sourceFile = makeSourceFile(ASSEMBLY_FIXTURE);

    const result = upsertCrossBcRelationEntry(sourceFile, HUB_APP_ACCOUNTS_ENTRY);

    // A failure to anchor is reported, never thrown — so the warning is the
    // assertion that proves the production resolver found the const.
    expect(result.warning, 'crossBcRelations must be anchorable in the characterised shape').to.be.undefined;
    expect(result.mutated).to.be.true;

    const declaration = sourceFile.getVariableDeclaration('crossBcRelations');
    const callExpr = declaration!.getInitializerIfKind(SyntaxKind.CallExpression);
    expect(callExpr!.getExpression().getText()).to.equal('defineRelationsPart');

    const arrowFn = callExpr!.getArguments()[1]?.asKind(SyntaxKind.ArrowFunction);
    const body = arrowFn?.getBody();
    const objectLiteral =
      body?.asKind(SyntaxKind.ParenthesizedExpression)?.getExpression().asKind(SyntaxKind.ObjectLiteralExpression) ??
      body?.asKind(SyntaxKind.ObjectLiteralExpression);
    expect(objectLiteral, 'defineRelationsPart callback returns an object literal').to.exist;

    // per-owner-module nesting: `hubApp: { application: ..., accounts: ... }`
    const hubAppObj = objectLiteral!
      .getProperty('hubApp')
      ?.asKind(SyntaxKind.PropertyAssignment)
      ?.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression);
    expect(hubAppObj, 'crossBcRelations.hubApp is a nested object literal').to.exist;
    expect(hubAppObj!.getProperty('application'), 'the pre-existing relation survives').to.exist;
    expect(hubAppObj!.getProperty('accounts'), 'the new relation lands in the SAME owner block').to.exist;
  });

  it('the production upsert anchors `auroraDrizzleRelations` and extends the existing union override rather than adding a second one', () => {
    const sourceFile = makeSourceFile(ASSEMBLY_FIXTURE);

    const result = upsertCrossBcRelationEntry(sourceFile, HUB_APP_ACCOUNTS_ENTRY);
    expect(result.warning, 'auroraDrizzleRelations must be anchorable in the characterised shape').to.be.undefined;

    const declaration = sourceFile.getVariableDeclaration('auroraDrizzleRelations');
    const objectLiteral = declaration?.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression);
    expect(objectLiteral, 'auroraDrizzleRelations is an object literal').to.exist;

    const properties = objectLiteral!.getProperties();
    const spreadIndices = properties
      .map((prop, index) => (Node.isSpreadAssignment(prop) ? index : -1))
      .filter((index) => index !== -1);
    const hubAppIndices = properties
      .map((prop, index) => (prop.asKind(SyntaxKind.PropertyAssignment)?.getName() === 'hubApp' ? index : -1))
      .filter((index) => index !== -1);

    expect(hubAppIndices, 'exactly ONE hubApp override, extended in place').to.have.lengthOf(1);
    expect(
      Math.max(...spreadIndices),
      'hubApp override follows every leading spread',
    ).to.be.lessThan(hubAppIndices[0]);

    const overrideText = properties[hubAppIndices[0]]
      .asKindOrThrow(SyntaxKind.PropertyAssignment)
      .getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression)
      .getText();
    // both the module's OWN-BC relations and the cross-BC set must be
    // present, neither replacing the other (design.md D2, spec.md scenario
    // "a module's own-BC entries and its cross-BC entries do not overwrite
    // each other").
    expect(overrideText).to.contain('...hubRelations.hubApp.relations');
    expect(overrideText).to.contain('...crossBcRelations.hubApp.relations');
  });
});
