/**
 * ObjectDriver.upsertSpread — reusable, position-aware spread-upsert AST
 * primitive (auto-register-bc-drizzle-schema, design.md D4).
 *
 * Extracted so spread insertion into an object literal is no longer inlined
 * ad hoc (the only prior precedent was inside
 * `CodeWriter.registerBcAggregatorInNavMain`). This primitive backs the new
 * `CodeWriter.registerBcInDrizzleAggregation` and is exercised directly here
 * against an in-memory `ts-morph` `Project`, mirroring
 * `test/generator/utils/relations-file.test.ts`'s pure AST-util style.
 *
 * design.md D3 (order gotcha): `position: 'spread-region'` MUST insert after
 * the last existing spread and BEFORE the first named property — never after
 * it — because a trailing spread would shadow hand-merged override bodies
 * (object spread is last-wins). The fixture below models exactly that shape:
 * leading spreads (`...iamRelations`, `...oAuthRelations`) followed by
 * hand-written override properties (`hubApp`, `iamAccount`) that reference a
 * `crossBcRelations` const — both of which must survive untouched.
 */

import { expect } from 'chai';
import { IndentationText, Project, QuoteKind, SyntaxKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import { ObjectDriver } from '../../../../../src/generator/engine/code-writer/drivers/object.driver.js';

// Mirrors CodeWriter's own ts-morph Project manipulationSettings
// (code-writer.ts constructor) — single quotes, 2-space indent, no forced
// trailing commas.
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
  return project.createSourceFile('aurora-drizzle-schema.ts', content);
}

/** Mirrors the real aggregation file shape: leading spreads + hand-written overrides. */
const AGGREGATION_FIXTURE = `import { iamSchema, iamRelations } from '@app/iam/iam.relations';
import { oAuthSchema, oAuthRelations } from '@app/o-auth/o-auth.relations';

const crossBcRelations = {
  hubApp: {
    accounts: r.many.iamAccount(),
  },
};

export const auroraDrizzleSchema = { ...iamSchema, ...oAuthSchema };

export const auroraDrizzleRelations = {
  ...iamRelations,
  ...oAuthRelations,
  hubApp: crossBcRelations.hubApp,
  iamAccount: { tenant: r.one.iamTenant() },
};
`;

function getObjectLiteral(
  sourceFile: ReturnType<typeof makeSourceFile>,
  variableName: string,
) {
  const decl = sourceFile.getVariableDeclarationOrThrow(variableName);
  return decl.getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression);
}

describe('ObjectDriver.upsertSpread', () => {
  it('inserts a new spread in the spread region — after the last spread, before the first named property', () => {
    const sourceFile = makeSourceFile(AGGREGATION_FIXTURE);
    const relationsObj = getObjectLiteral(sourceFile, 'auroraDrizzleRelations');

    const mutated = ObjectDriver.upsertSpread(relationsObj, 'commonRelations', {
      position: 'spread-region',
    });

    expect(mutated).to.equal(true);
    const written = sourceFile.getFullText();
    // `hubApp:` also appears earlier inside the `crossBcRelations` const, so
    // scope the search to the `auroraDrizzleRelations` object literal itself.
    const relationsDeclPos = written.indexOf('export const auroraDrizzleRelations');
    const oAuthPos = written.indexOf('...oAuthRelations', relationsDeclPos);
    const commonPos = written.indexOf('...commonRelations', relationsDeclPos);
    const hubAppPos = written.indexOf('hubApp:', relationsDeclPos);
    expect(commonPos).to.be.greaterThan(oAuthPos);
    expect(commonPos).to.be.lessThan(hubAppPos);
  });

  it('preserves the crossBcRelations const and override property bodies untouched', () => {
    const sourceFile = makeSourceFile(AGGREGATION_FIXTURE);
    const relationsObj = getObjectLiteral(sourceFile, 'auroraDrizzleRelations');

    ObjectDriver.upsertSpread(relationsObj, 'commonRelations', {
      position: 'spread-region',
    });

    const written = sourceFile.getFullText();
    expect(written).to.contain('const crossBcRelations = {');
    expect(written).to.contain('accounts: r.many.iamAccount()');
    expect(written).to.contain('hubApp: crossBcRelations.hubApp');
    expect(written).to.contain('iamAccount: { tenant: r.one.iamTenant() }');
  });

  it('is idempotent — upserting an already-present spread expression is a no-op', () => {
    const sourceFile = makeSourceFile(AGGREGATION_FIXTURE);
    const relationsObj = getObjectLiteral(sourceFile, 'auroraDrizzleRelations');

    const mutated = ObjectDriver.upsertSpread(relationsObj, 'oAuthRelations', {
      position: 'spread-region',
    });

    expect(mutated).to.equal(false);
  });

  it('running the same upsert twice yields identical output and a false mutation flag on the second call', () => {
    const sourceFile = makeSourceFile(AGGREGATION_FIXTURE);
    const relationsObj = getObjectLiteral(sourceFile, 'auroraDrizzleRelations');

    ObjectDriver.upsertSpread(relationsObj, 'commonRelations', {
      position: 'spread-region',
    });
    const once = sourceFile.getFullText();

    const secondMutated = ObjectDriver.upsertSpread(relationsObj, 'commonRelations', {
      position: 'spread-region',
    });
    const twice = sourceFile.getFullText();

    expect(secondMutated).to.equal(false);
    expect(twice).to.equal(once);
  });

  it('keeps the previously registered schema spreads in relative order (all-spreads object)', () => {
    const sourceFile = makeSourceFile(AGGREGATION_FIXTURE);
    const schemaObj = getObjectLiteral(sourceFile, 'auroraDrizzleSchema');

    ObjectDriver.upsertSpread(schemaObj, 'commonSchema', {
      position: 'spread-region',
    });

    const written = sourceFile.getFullText();
    const iamPos = written.indexOf('...iamSchema');
    const oAuthPos = written.indexOf('...oAuthSchema');
    const commonPos = written.indexOf('...commonSchema');
    expect(iamPos).to.be.lessThan(oAuthPos);
    expect(oAuthPos).to.be.lessThan(commonPos);
  });

  it('supports the empty-object base case — spread-region insertion into `{}`', () => {
    const sourceFile = makeSourceFile(
      'export const auroraDrizzleSchema = {};\n',
    );
    const schemaObj = getObjectLiteral(sourceFile, 'auroraDrizzleSchema');

    const mutated = ObjectDriver.upsertSpread(schemaObj, 'commonSchema', {
      position: 'spread-region',
    });

    expect(mutated).to.equal(true);
    expect(schemaObj.getProperties()).to.have.lengthOf(1);
    expect(sourceFile.getFullText()).to.contain('...commonSchema');
  });
});
