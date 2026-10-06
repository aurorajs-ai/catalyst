/**
 * TDD tests for the `wireBridgesModule` helper in package-helpers.ts
 *
 * Tests idempotent wiring of `@bridges/bridges.module.ts` for the identity members:
 * - First run produces the golden-reference shape, with no IAM seeder bridge or token.
 * - `IAM_CLIENT_READER` comes from the `client` barrel the `iam` package distributes.
 * - Second run is a no-op (no duplicate elements).
 * - exports array contains only Symbol tokens (HR-BRIDGES-002).
 */

import { expect } from 'chai';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import { wireBridgesModule } from '../../../src/generator/packages/package-helpers.js';

/** The scaffold's empty bridges.module.ts (mirrors aurora-hub's clean install). */
const SCAFFOLD_BRIDGES_MODULE = `import { Global, Module } from '@nestjs/common';

/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 */
@Global()
@Module({
  imports: [],
  providers: [
],
  exports: [
],
})
export class BridgesModule {}
`;

function makeSourceFile(content = SCAFFOLD_BRIDGES_MODULE) {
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
  return project.createSourceFile('@bridges/bridges.module.ts', content);
}

/**
 * Read the element count of a named @Module({…}) array property
 * from a ts-morph SourceFile.
 */
function getModuleArrayLength(
  sf: import('ts-morph').SourceFile,
  propertyName: string,
): number {
  const args = sf
    .getClass('BridgesModule')!
    .getDecorator('Module')!
    .getArguments()[0] as import('ts-morph').ObjectLiteralExpression;
  const prop = args.getProperty(
    propertyName,
  ) as import('ts-morph').PropertyAssignment;
  const array =
    prop.getInitializer() as import('ts-morph').ArrayLiteralExpression;
  return array.getElements().length;
}

/** The trimmed text of every element of a named @Module({…}) array property. */
function getModuleArrayTexts(sf: import('ts-morph').SourceFile, propertyName: string): string[] {
  const args = sf
    .getClass('BridgesModule')!
    .getDecorator('Module')!
    .getArguments()[0] as import('ts-morph').ObjectLiteralExpression;
  const prop = args.getProperty(propertyName) as import('ts-morph').PropertyAssignment;
  const array = prop.getInitializer() as import('ts-morph').ArrayLiteralExpression;
  return array.getElements().map((el) => el.getText().trim());
}

describe('package-helpers — wireBridgesModule', () => {
  describe('first run: produces golden-reference shape', () => {
    it('adds IamModule and OAuthModule to @Module.imports', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      expect(getModuleArrayTexts(sourceFile, 'imports')).to.have.members([
        'OAuthModule',
        'IamModule',
      ]);
    });

    it('adds exactly the seven identity bridges to @Module.providers', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      expect(getModuleArrayTexts(sourceFile, 'providers')).to.have.members([
        'iamClientReaderBridge',
        'credentialVerifierBridge',
        'accountLoaderBridge',
        'accountCacheInvalidatorBridge',
        'iamAccountSessionRevokerBridge',
        'accessTokenStateReaderBridge',
        'oAuthSecondFactorBridge',
      ]);
    });

    it('exports exactly the seven identity Symbol tokens, no Adapter classes (HR-BRIDGES-002)', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const elements = getModuleArrayTexts(sourceFile, 'exports');

      // Every exported element must be a SCREAMING_SNAKE token (only caps, digits, underscores).
      for (const el of elements) {
        expect(el, `export element "${el}" must be a SCREAMING_SNAKE token`).to.match(
          /^[A-Z][A-Z0-9_]*$/,
        );
      }

      expect(elements).to.have.members([
        'IAM_CLIENT_READER',
        'CREDENTIAL_VERIFIER',
        'ACCOUNT_LOADER',
        'ACCOUNT_CACHE_INVALIDATOR',
        'IAM_ACCOUNT_SESSION_REVOKER',
        'ACCESS_TOKEN_STATE_READER',
        'OAUTH_SECOND_FACTOR',
      ]);
    });

    it('imports IamModule from @api/iam/iam.module.js', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration('@api/iam/iam.module.js');
      expect(importDecl, 'import from @api/iam/iam.module.js must exist').to.exist;
      const names = importDecl!.getNamedImports().map((n) => n.getName());
      expect(names).to.include('IamModule');
    });

    it('imports OAuthModule from @api/o-auth/o-auth.module.js', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration('@api/o-auth/o-auth.module.js');
      expect(importDecl, 'import from @api/o-auth/o-auth.module.js must exist').to.exist;
      const names = importDecl!.getNamedImports().map((n) => n.getName());
      expect(names).to.include('OAuthModule');
    });

    it('imports the four authentication tokens from the @aurora/modules/index.js barrel, as the golden reference does', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      expect(
        sourceFile.getImportDeclaration('@aurora/modules/authentication/domain/ports/index.js'),
        'no deep import into the authentication ports',
      ).to.not.exist;
      const importDecl = sourceFile.getImportDeclaration('@aurora/modules/index.js');
      expect(importDecl, 'import from @aurora/modules/index.js must exist').to.exist;
      const names = importDecl!.getNamedImports().map((n) => n.getName());
      expect(names).to.include('ACCOUNT_LOADER');
      expect(names).to.include('CREDENTIAL_VERIFIER');
      expect(names).to.include('ACCOUNT_CACHE_INVALIDATOR');
      expect(names).to.include('ACCESS_TOKEN_STATE_READER');
    });

    it('imports IAM_ACCOUNT_SESSION_REVOKER from @bridges/iam/account-session/index.js, the barrel the iam package ships', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration('@bridges/iam/account-session/index.js');
      expect(importDecl, 'import from @bridges/iam/account-session/index.js must exist').to.exist;
      expect(importDecl!.getNamedImports().map((n) => n.getName())).to.deep.equal([
        'IAM_ACCOUNT_SESSION_REVOKER',
      ]);
    });

    it('imports OAUTH_SECOND_FACTOR from @bridges/o-auth/second-factor/index.js, the barrel the o-auth package ships', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration('@bridges/o-auth/second-factor/index.js');
      expect(importDecl, 'import from @bridges/o-auth/second-factor/index.js must exist').to.exist;
      expect(importDecl!.getNamedImports().map((n) => n.getName())).to.deep.equal([
        'OAUTH_SECOND_FACTOR',
      ]);
    });

    it('imports IAM_CLIENT_READER from @bridges/iam/client/index.js, the barrel the iam package ships', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration('@bridges/iam/client/index.js');
      expect(importDecl, 'import from @bridges/iam/client/index.js must exist').to.exist;
      expect(importDecl!.getNamedImports().map((n) => n.getName())).to.deep.equal([
        'IAM_CLIENT_READER',
      ]);
      expect(
        sourceFile.getImportDeclaration('@bridges/iam/index.js'),
        '@bridges/iam/index.js does not exist in the iam package',
      ).to.be.undefined;
    });

    it('imports exactly the seven identity bridges from @bridges/providers/index.js', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration('@bridges/providers/index.js');
      expect(importDecl, 'import from @bridges/providers/index.js must exist').to.exist;
      const names = importDecl!.getNamedImports().map((n) => n.getName());
      expect(names).to.have.members([
        'accountLoaderBridge',
        'credentialVerifierBridge',
        'iamClientReaderBridge',
        'accountCacheInvalidatorBridge',
        'iamAccountSessionRevokerBridge',
        'accessTokenStateReaderBridge',
        'oAuthSecondFactorBridge',
      ]);
    });

    it('mentions no IAM seeder bridge or token anywhere', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const text = sourceFile.getFullText();
      expect(text).to.not.match(/Seeder/);
      expect(text).to.not.match(/_SEEDER/);
    });

    it('preserves the @Global() decorator', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      expect(sourceFile.getFullText()).to.include('@Global()');
    });
  });

  describe('second run: idempotency (no duplicate elements)', () => {
    it('@Module.imports has exactly 2 elements (IamModule + OAuthModule) after two runs', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      wireBridgesModule(sourceFile);
      expect(getModuleArrayLength(sourceFile, 'imports'), '@Module.imports after 2 runs').to.equal(2);
    });

    it('@Module.providers has exactly 7 elements after two runs', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      wireBridgesModule(sourceFile);
      expect(getModuleArrayLength(sourceFile, 'providers'), '@Module.providers after 2 runs').to.equal(7);
    });

    it('@Module.exports has exactly 7 elements after two runs', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      wireBridgesModule(sourceFile);
      expect(getModuleArrayLength(sourceFile, 'exports'), '@Module.exports after 2 runs').to.equal(7);
    });
  });
});
