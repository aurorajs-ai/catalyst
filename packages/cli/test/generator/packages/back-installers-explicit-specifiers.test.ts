/**
 * TDD test for the `catalyst add <package>` installer mechanism
 * (packages/cli/src/generator/packages/installers/**), the separate hand-built-specifier
 * surface from the `.eta` codegen templates covered by group 6.
 *
 * `authorization-code` is the representative installer: it is wired into `PACKAGES`
 * (reachable via `catalyst add authorization-code`) and its `ctx.sourceFile(...)` segments match the real
 * scaffold layout (`src/@aurora/shared.module.ts`, `src/@aurora/decorators/auth.decorator.ts`),
 * so running its `install()` end-to-end against an in-memory project exercises the same
 * `ImportDriver.createImportItems` call path a real `catalyst add authorization-code` invocation would.
 */

import { expect } from 'chai';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import installAuthorizationCode from '../../../src/generator/packages/installers/authorization-code.js';

const STUB_SHARED_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
  providers: [
],
  exports: [
],
})
export class SharedModule {}
`;

const STUB_AUTH_DECORATOR = `import { UseGuards, applyDecorators } from '@nestjs/common';

export function Auth(...permissions: string[]) {
  return applyDecorators(UseGuards());
}
`;

const STUB_APP_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
})
export class AppModule {}
`;

function makeContext(): PackageInstallerContext {
  const cwd = '/workspace';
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
  project.createSourceFile(
    join(cwd, 'src', '@aurora', 'shared.module.ts'),
    STUB_SHARED_MODULE,
  );
  project.createSourceFile(
    join(cwd, 'src', '@aurora', 'decorators', 'auth.decorator.ts'),
    STUB_AUTH_DECORATOR,
  );
  project.createSourceFile(join(cwd, 'src', 'app.module.ts'), STUB_APP_MODULE);

  return {
    codeWriterFor() {
      throw new Error('codeWriterFor is not used by the authorization-code installer');
    },
    cwd,
    async exec() {},
    async install() {},
    project,
    sourceFile: (...segments: string[]) =>
      project.getSourceFileOrThrow(join(cwd, 'src', ...segments)),
  };
}

describe('installers/authorization-code — explicit ESM specifiers', () => {
  it('imports HttpModule from the bare package specifier @nestjs/axios, untouched', async () => {
    const ctx = makeContext();
    await installAuthorizationCode(ctx);

    const sharedModule = ctx.sourceFile('@aurora', 'shared.module.ts');
    const importDecl = sharedModule.getImportDeclaration('@nestjs/axios');
    expect(importDecl, 'import from @nestjs/axios must exist').to.exist;
  });

  it('imports the two auth guards from the explicit barrel specifier @app/authorization-code/index.js', async () => {
    const ctx = makeContext();
    await installAuthorizationCode(ctx);

    const authDecorator = ctx.sourceFile(
      '@aurora',
      'decorators',
      'auth.decorator.ts',
    );
    const importDecl = authDecorator.getImportDeclaration(
      '@app/authorization-code/index.js',
    );
    expect(
      importDecl,
      'import from @app/authorization-code/index.js must exist',
    ).to.exist;
    const names = importDecl!.getNamedImports().map((n) => n.getName());
    expect(names).to.include('AuthenticationJwtGuard');
    expect(names).to.include('AuthorizationPermissionsGuard');
  });
});
