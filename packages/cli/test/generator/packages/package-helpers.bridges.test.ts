/**
 * TDD tests for the `wireBridgesModule` helper in package-helpers.ts
 *
 * Tests idempotent wiring of `@bridges/bridges.module.ts`:
 * - First run produces the golden-reference shape.
 * - Second run is a no-op (no duplicate elements).
 * - exports array contains only Symbol tokens (HR-BRIDGES-001).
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

describe('package-helpers — wireBridgesModule', () => {
  describe('first run: produces golden-reference shape', () => {
    it('adds IamModule and OAuthModule to @Module.imports', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const text = sourceFile.getFullText();
      expect(text).to.include('IamModule');
      expect(text).to.include('OAuthModule');
    });

    it('adds all five bridge providers to @Module.providers', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const text = sourceFile.getFullText();
      expect(text).to.include('iamClientReaderBridge');
      expect(text).to.include('credentialVerifierBridge');
      expect(text).to.include('accountLoaderBridge');
      expect(text).to.include('iamBoundedContextSeederBridge');
      expect(text).to.include('iamPermissionSeederBridge');
    });

    it('exports only Symbol tokens, no Adapter classes (HR-BRIDGES-001)', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      // Retrieve the @Module.exports array via ts-morph to assert each element
      // is a SCREAMING_SNAKE_CASE token — not a trailing-comma-sensitive text scan.
      const args = sourceFile
        .getClass('BridgesModule')!
        .getDecorator('Module')!
        .getArguments()[0] as import('ts-morph').ObjectLiteralExpression;
      const exportsProp = args.getProperty(
        'exports',
      ) as import('ts-morph').PropertyAssignment;
      const array =
        exportsProp.getInitializer() as import('ts-morph').ArrayLiteralExpression;
      const elements = array.getElements().map((el) => el.getText().trim());

      // Every exported element must be a SCREAMING_SNAKE token (only caps, digits, underscores).
      for (const el of elements) {
        expect(el, `export element "${el}" must be a SCREAMING_SNAKE token`).to.match(
          /^[A-Z][A-Z0-9_]*$/,
        );
      }

      // Must include all five expected token names.
      expect(elements).to.include('IAM_CLIENT_READER');
      expect(elements).to.include('CREDENTIAL_VERIFIER');
      expect(elements).to.include('ACCOUNT_LOADER');
      expect(elements).to.include('IAM_BOUNDED_CONTEXT_SEEDER');
      expect(elements).to.include('IAM_PERMISSION_SEEDER');
    });

    it('imports IamModule from @api/iam/iam.module.js', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration(
        '@api/iam/iam.module.js',
      );
      expect(importDecl, 'import from @api/iam/iam.module.js must exist').to
        .exist;
      const names = importDecl!.getNamedImports().map((n) => n.getName());
      expect(names).to.include('IamModule');
    });

    it('imports OAuthModule from @api/o-auth/o-auth.module.js', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration(
        '@api/o-auth/o-auth.module.js',
      );
      expect(
        importDecl,
        'import from @api/o-auth/o-auth.module.js must exist',
      ).to.exist;
      const names = importDecl!.getNamedImports().map((n) => n.getName());
      expect(names).to.include('OAuthModule');
    });

    it('imports ACCOUNT_LOADER and CREDENTIAL_VERIFIER from @aurora/modules/authentication/domain/ports/index.js', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration(
        '@aurora/modules/authentication/domain/ports/index.js',
      );
      expect(
        importDecl,
        'import from @aurora/modules/authentication/domain/ports/index.js must exist',
      ).to.exist;
      const names = importDecl!.getNamedImports().map((n) => n.getName());
      expect(names).to.include('ACCOUNT_LOADER');
      expect(names).to.include('CREDENTIAL_VERIFIER');
    });

    it('imports iam tokens from @bridges/iam/index.js', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration('@bridges/iam/index.js');
      expect(importDecl, 'import from @bridges/iam/index.js must exist').to
        .exist;
      const names = importDecl!.getNamedImports().map((n) => n.getName());
      expect(names).to.include('IAM_BOUNDED_CONTEXT_SEEDER');
      expect(names).to.include('IAM_CLIENT_READER');
      expect(names).to.include('IAM_PERMISSION_SEEDER');
    });

    it('imports bridge providers from @bridges/providers/index.js', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const importDecl = sourceFile.getImportDeclaration(
        '@bridges/providers/index.js',
      );
      expect(importDecl, 'import from @bridges/providers/index.js must exist')
        .to.exist;
      const names = importDecl!.getNamedImports().map((n) => n.getName());
      expect(names).to.include('accountLoaderBridge');
      expect(names).to.include('credentialVerifierBridge');
      expect(names).to.include('iamBoundedContextSeederBridge');
      expect(names).to.include('iamClientReaderBridge');
      expect(names).to.include('iamPermissionSeederBridge');
    });

    it('preserves the @Global() decorator', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      const text = sourceFile.getFullText();
      expect(text).to.include('@Global()');
    });
  });

  describe('second run: idempotency (no duplicate elements)', () => {
    it('@Module.imports has exactly 2 elements (IamModule + OAuthModule) after two runs', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      wireBridgesModule(sourceFile);
      const count = getModuleArrayLength(sourceFile, 'imports');
      expect(count, '@Module.imports element count after 2 runs').to.equal(2);
    });

    it('@Module.providers has exactly 5 elements after two runs', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      wireBridgesModule(sourceFile);
      const count = getModuleArrayLength(sourceFile, 'providers');
      expect(count, '@Module.providers element count after 2 runs').to.equal(5);
    });

    it('@Module.exports has exactly 5 elements after two runs', () => {
      const sourceFile = makeSourceFile();
      wireBridgesModule(sourceFile);
      wireBridgesModule(sourceFile);
      const count = getModuleArrayLength(sourceFile, 'exports');
      expect(count, '@Module.exports element count after 2 runs').to.equal(5);
    });
  });
});
