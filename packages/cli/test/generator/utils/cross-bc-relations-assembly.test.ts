/**
 * Characterisation (task 1.3) + implementation coverage (group 3) for the
 * merged Drizzle assembly point `backend/src/@config/drizzle/aurora-drizzle-schema.ts`
 * (design.md D1/D2, tasks.md group 3 of `generate-cross-bc-drizzle-relations`).
 *
 * Per the apply-session's hard constraints, this file never reads or edits
 * the REAL `aurora-drizzle-schema.ts` — it builds a FIXTURE that reproduces
 * the two structures the upsert must anchor, verified against the real
 * file's shape at the time this change was authored (`crossBcRelations`
 * built with `defineRelationsPart`, and the named union override properties
 * — e.g. `hubApp: { ...hubRelations.hubApp, relations: { ...own, ...cross } }`
 * — following the leading spreads in `auroraDrizzleRelations`).
 */

import { expect } from 'chai';
import { IndentationText, Node, Project, QuoteKind, SyntaxKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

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

describe('aurora-drizzle-schema.ts assembly shape — characterisation (tasks.md 1.3)', () => {
  it('anchors the `crossBcRelations` const as a `defineRelationsPart(auroraDrizzleSchema, (r) => ({ ... }))` call', () => {
    const sourceFile = makeSourceFile(ASSEMBLY_FIXTURE);

    const declaration = sourceFile.getVariableDeclaration('crossBcRelations');
    expect(declaration, 'crossBcRelations variable declaration').to.exist;

    const callExpr = declaration!.getInitializerIfKind(SyntaxKind.CallExpression);
    expect(callExpr, 'crossBcRelations initializer is a call expression').to.exist;
    expect(callExpr!.getExpression().getText()).to.equal('defineRelationsPart');

    const arrowFn = callExpr!.getArguments()[1]?.asKind(SyntaxKind.ArrowFunction);
    const body = arrowFn?.getBody();
    const objectLiteral =
      body?.asKind(SyntaxKind.ParenthesizedExpression)?.getExpression().asKind(SyntaxKind.ObjectLiteralExpression) ??
      body?.asKind(SyntaxKind.ObjectLiteralExpression);
    expect(objectLiteral, 'defineRelationsPart callback returns an object literal').to.exist;

    // per-owner-module nesting: `hubApp: { application: r.one...(...) }`
    const hubAppProp = objectLiteral!.getProperty('hubApp');
    const hubAppObj = hubAppProp?.asKind(SyntaxKind.PropertyAssignment)?.getInitializerIfKind(
      SyntaxKind.ObjectLiteralExpression,
    );
    expect(hubAppObj, 'crossBcRelations.hubApp is a nested object literal').to.exist;
    expect(hubAppObj!.getProperty('application')).to.exist;
  });

  it('anchors the named union override properties following the leading spreads in `auroraDrizzleRelations`', () => {
    const sourceFile = makeSourceFile(ASSEMBLY_FIXTURE);

    const declaration = sourceFile.getVariableDeclaration('auroraDrizzleRelations');
    const objectLiteral = declaration?.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression);
    expect(objectLiteral, 'auroraDrizzleRelations is an object literal').to.exist;

    const properties = objectLiteral!.getProperties();
    const spreadIndices = properties
      .map((prop, index) => (Node.isSpreadAssignment(prop) ? index : -1))
      .filter((index) => index !== -1);
    const hubAppIndex = properties.findIndex(
      (prop) => prop.asKind(SyntaxKind.PropertyAssignment)?.getName() === 'hubApp',
    );

    expect(hubAppIndex, 'hubApp override property exists').to.be.greaterThan(-1);
    expect(
      Math.max(...spreadIndices),
      'hubApp override follows every leading spread',
    ).to.be.lessThan(hubAppIndex);

    const hubAppOverride = properties[hubAppIndex]
      .asKindOrThrow(SyntaxKind.PropertyAssignment)
      .getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression);
    const overrideText = hubAppOverride.getText();
    // both the module's OWN-BC relations and the cross-BC set must be
    // present, neither replacing the other (design.md D2, spec.md scenario
    // "a module's own-BC entries and its cross-BC entries do not overwrite
    // each other").
    expect(overrideText).to.contain('...hubRelations.hubApp.relations');
    expect(overrideText).to.contain('...crossBcRelations.hubApp.relations');
  });
});
