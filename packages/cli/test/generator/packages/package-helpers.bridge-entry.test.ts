/**
 * `wireBridgeEntry`: registers ONE adapter, its bridge provider and its port token in
 * `@bridges/bridges.module.ts`. Used by a package whose adapter lives in the consumer's
 * territory (HR-BRIDGES-003, E3), so the adapter is a provider of `BridgesModule` itself.
 */

import { expect } from 'chai';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import { type BridgeEntry, wireBridgeEntry } from '../../../src/generator/packages/package-helpers.js';

const BRIDGES_MODULE = `import { IamModule } from '@api/iam/iam.module.js';
import { Global, Module } from '@nestjs/common';

@Global()
@Module({
  imports: [IamModule],
  providers: [
    existingBridge,
],
  exports: [
    EXISTING_TOKEN,
],
})
export class BridgesModule {}
`;

const ENTRY: BridgeEntry = {
  adapter: {
    importPath: '@bridges/production-planning/operator-account/adapters/index.js',
    name: 'IamOperatorAccountReaderAdapter',
  },
  bridge: 'productionPlanningOperatorAccountReaderBridge',
  token: {
    importPath: '@bridges/production-planning/operator-account/ports/index.js',
    name: 'PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER',
  },
};

function makeSourceFile() {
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
  return project.createSourceFile('@bridges/bridges.module.ts', BRIDGES_MODULE);
}

function arrayTexts(sf: import('ts-morph').SourceFile, propertyName: string): string[] {
  const args = sf
    .getClass('BridgesModule')!
    .getDecorator('Module')!
    .getArguments()[0] as import('ts-morph').ObjectLiteralExpression;
  const prop = args.getProperty(propertyName) as import('ts-morph').PropertyAssignment;
  return (prop.getInitializer() as import('ts-morph').ArrayLiteralExpression)
    .getElements()
    .map((el) => el.getText().trim());
}

describe('package-helpers — wireBridgeEntry', () => {
  it('registers the adapter class and the bridge as providers, after what was already there', () => {
    const sf = makeSourceFile();

    wireBridgeEntry(sf, ENTRY);

    expect(arrayTexts(sf, 'providers')).to.deep.equal([
      'existingBridge',
      'IamOperatorAccountReaderAdapter',
      'productionPlanningOperatorAccountReaderBridge',
    ]);
  });

  it('exports only the port token, never the adapter class (HR-BRIDGES-003)', () => {
    const sf = makeSourceFile();

    wireBridgeEntry(sf, ENTRY);

    expect(arrayTexts(sf, 'exports')).to.deep.equal([
      'EXISTING_TOKEN',
      'PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER',
    ]);
  });

  it('imports the adapter and the token from their module barrels, and the bridge from the providers barrel', () => {
    const sf = makeSourceFile();

    wireBridgeEntry(sf, ENTRY);

    const named = (specifier: string) =>
      sf.getImportDeclaration(specifier)?.getNamedImports().map((n) => n.getName());
    expect(named(ENTRY.adapter.importPath)).to.deep.equal(['IamOperatorAccountReaderAdapter']);
    expect(named(ENTRY.token.importPath)).to.deep.equal(['PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER']);
    expect(named('@bridges/providers/index.js')).to.deep.equal([
      'productionPlanningOperatorAccountReaderBridge',
    ]);
  });

  it('leaves the imports of the module untouched: importing the supplier module stays with the installer', () => {
    const sf = makeSourceFile();

    wireBridgeEntry(sf, ENTRY);

    expect(arrayTexts(sf, 'imports')).to.deep.equal(['IamModule']);
  });

  it('is idempotent: a second run yields the same file', () => {
    const sf = makeSourceFile();
    wireBridgeEntry(sf, ENTRY);
    const first = sf.getFullText();

    wireBridgeEntry(sf, ENTRY);

    expect(sf.getFullText()).to.equal(first);
  });
});
