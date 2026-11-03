/**
 * ObjectDriver.upsertSpread — idempotent spread-upsert AST primitive, exercised directly against an
 * in-memory `ts-morph` `Project`, mirroring `test/generator/utils/relations-file.test.ts`'s pure
 * AST-util style.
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
  it('appends a new spread after the existing properties and leaves them untouched', () => {
    const sourceFile = makeSourceFile(AGGREGATION_FIXTURE);
    const relationsObj = getObjectLiteral(sourceFile, 'auroraDrizzleRelations');

    const mutated = ObjectDriver.upsertSpread(relationsObj, 'commonRelations');

    expect(mutated).to.equal(true);
    const written = sourceFile.getFullText();
    const relationsDeclPos = written.indexOf('export const auroraDrizzleRelations');
    const iamAccountPos = written.indexOf('iamAccount:', relationsDeclPos);
    const commonPos = written.indexOf('...commonRelations', relationsDeclPos);
    expect(commonPos).to.be.greaterThan(iamAccountPos);
    expect(written).to.contain('const crossBcRelations = {');
    expect(written).to.contain('accounts: r.many.iamAccount()');
    expect(written).to.contain('hubApp: crossBcRelations.hubApp');
    expect(written).to.contain('iamAccount: { tenant: r.one.iamTenant() }');
  });

  it('is idempotent — upserting an already-present spread expression is a no-op', () => {
    const sourceFile = makeSourceFile(AGGREGATION_FIXTURE);
    const relationsObj = getObjectLiteral(sourceFile, 'auroraDrizzleRelations');

    const mutated = ObjectDriver.upsertSpread(relationsObj, 'oAuthRelations');

    expect(mutated).to.equal(false);
  });

  it('running the same upsert twice yields identical output and a false mutation flag on the second call', () => {
    const sourceFile = makeSourceFile(AGGREGATION_FIXTURE);
    const relationsObj = getObjectLiteral(sourceFile, 'auroraDrizzleRelations');

    ObjectDriver.upsertSpread(relationsObj, 'commonRelations');
    const once = sourceFile.getFullText();

    const secondMutated = ObjectDriver.upsertSpread(relationsObj, 'commonRelations');
    const twice = sourceFile.getFullText();

    expect(secondMutated).to.equal(false);
    expect(twice).to.equal(once);
  });

  it('keeps the previously registered schema spreads in relative order (all-spreads object)', () => {
    const sourceFile = makeSourceFile(AGGREGATION_FIXTURE);
    const schemaObj = getObjectLiteral(sourceFile, 'auroraDrizzleSchema');

    ObjectDriver.upsertSpread(schemaObj, 'commonSchema');

    const written = sourceFile.getFullText();
    const iamPos = written.indexOf('...iamSchema');
    const oAuthPos = written.indexOf('...oAuthSchema');
    const commonPos = written.indexOf('...commonSchema');
    expect(iamPos).to.be.lessThan(oAuthPos);
    expect(oAuthPos).to.be.lessThan(commonPos);
  });

  it('supports the empty-object base case — insertion into `{}`', () => {
    const sourceFile = makeSourceFile(
      'export const auroraDrizzleSchema = {};\n',
    );
    const schemaObj = getObjectLiteral(sourceFile, 'auroraDrizzleSchema');

    const mutated = ObjectDriver.upsertSpread(schemaObj, 'commonSchema');

    expect(mutated).to.equal(true);
    expect(schemaObj.getProperties()).to.have.lengthOf(1);
    expect(sourceFile.getFullText()).to.contain('...commonSchema');
  });
});
