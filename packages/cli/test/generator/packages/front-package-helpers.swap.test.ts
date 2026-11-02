/**
 * Tests for `swapCurrentAccountAdapter` in `front-package-helpers.ts`.
 *
 * Coverage:
 * 1. First run: swaps `useClass` from `AnonymousCurrentAccountAdapter` to
 *    `CurrentAccountIamAdapter`, adds the iam adapter import, and removes
 *    `AnonymousCurrentAccountAdapter` from the `@aurora` named imports.
 * 2. Second run: byte-identical output (full idempotency).
 * 3. Assertions use ts-morph node queries, NOT substring presence alone,
 *    so a tautological test that passes regardless of logic is avoided.
 */

import type { PropertyAssignment } from 'ts-morph';

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Project, SyntaxKind } from 'ts-morph';

import type { FrontPackageInstallerContext } from '../../../src/generator/packages/front-package-installer.js';

import { swapCurrentAccountAdapter } from '../../../src/generator/packages/front-package-helpers.js';

// Fixture of the CurrentAccountService binding file (aurora-port.providers.ts), scaffold shape.
const AURORA_PROVIDER_FIXTURE = `import {
  inject,
  provideAppInitializer,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import {
  AUTH_GUARD,
  AuthenticationAuroraAdapterService,
  authenticationPasswordGuard,
  AuthenticationService,
  CurrentAccountService,
  LangService,
  provideApollo,
  provideAuthenticatedInitializer,
  provideAuthentication,
  provideValidationMessages,
  AnonymousCurrentAccountAdapter,
} from '@aurora';
export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  provideAuthentication(),
  ...provideApollo(),
  { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
  provideAuthenticatedInitializer(() => inject(CurrentAccountService).load()),
  { provide: AUTH_GUARD, useValue: authenticationPasswordGuard },
  provideValidationMessages({
    uniqueEmail: { key: 'Validations.UniqueEmail' },
  }),
  { provide: CurrentAccountService, useClass: AnonymousCurrentAccountAdapter }
];
`;

function buildContext(frontendDir: string): FrontPackageInstallerContext {
  const project = new Project({
    compilerOptions: {
      allowJs: true,
      skipLibCheck: true,
    },
    skipAddingFilesFromTsConfig: true,
  });

  const sourceFile = (...segments: string[]) =>
    project.addSourceFileAtPath(join(frontendDir, 'src', ...segments));

  return {
    codeWriterFor(_bc: string) {
      throw new Error('codeWriterFor not needed in swap test');
    },
    cwd: frontendDir,
    async exec(_cmd: string, _args: string[]) {},
    project,
    sourceFile,
    srcDirectory: 'frontend/src',
  };
}

/**
 * Query helper: find the useClass value for a provider identified by its `provide:` value.
 * Uses ts-morph AST traversal — fails (returns undefined) if the logic broke.
 */
function findUseClassForProvider(
  project: Project,
  filePath: string,
  provideValue: string,
): string | undefined {
  // Re-open with a fresh project to avoid cached state
  const freshProject = new Project({
    compilerOptions: { allowJs: true, skipLibCheck: true },
    skipAddingFilesFromTsConfig: true,
  });
  const sf = freshProject.addSourceFileAtPath(filePath);

  for (const obj of sf.getDescendantsOfKind(SyntaxKind.ObjectLiteralExpression)) {
    const provideProp = obj.getProperty('provide') as PropertyAssignment | undefined;
    if (!provideProp) continue;

    const provideInit = (provideProp as PropertyAssignment).getInitializer();
    if (!provideInit) continue;
    if (!provideInit.getText().includes(provideValue)) continue;

    const useClassProp = obj.getProperty('useClass') as PropertyAssignment | undefined;
    if (!useClassProp) continue;

    return (useClassProp as PropertyAssignment).getInitializer()?.getText();
  }

  return undefined;
}

describe('swapCurrentAccountAdapter', () => {
  let tempDir: string;
  let frontendDir: string;
  let providerPath: string;

  beforeEach(() => {
    tempDir = join(tmpdir(), `aurora-swap-${Date.now()}`);
    frontendDir = join(tempDir, 'frontend');
    providerPath = join(frontendDir, 'src', 'app', 'aurora-port.providers.ts');

    // Create directory structure + fixture file
    fs.mkdirSync(join(frontendDir, 'src', 'app'), { recursive: true });
    fs.writeFileSync(providerPath, AURORA_PROVIDER_FIXTURE, 'utf8');
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  describe('first run — perform the swap', () => {
    it('adds CurrentAccountIamAdapter import from the iam account adapters barrel, never the module barrel', () => {
      const ctx = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx);

      const project = new Project({
        compilerOptions: { allowJs: true, skipLibCheck: true },
        skipAddingFilesFromTsConfig: true,
      });
      const sf = project.addSourceFileAtPath(providerPath);

      const iamImport = sf.getImportDeclaration(
        (d) => d.getModuleSpecifierValue() === './domains/admin/apps/iam/account/adapters',
      );
      expect(iamImport, 'should add import from iam/account').to.exist;

      const names = iamImport!.getNamedImports().map((n) => n.getName());
      expect(names).to.include('CurrentAccountIamAdapter');
    });

    it('sets useClass of the CurrentAccountService provider to CurrentAccountIamAdapter', () => {
      const ctx = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx);

      const useClassText = findUseClassForProvider(
        ctx.project,
        providerPath,
        'CurrentAccountService',
      );

      expect(useClassText, 'useClass property must exist on CurrentAccountService provider').to.exist;
      expect(useClassText).to.equal('CurrentAccountIamAdapter');
    });

    it('removes AnonymousCurrentAccountAdapter from the @aurora named imports', () => {
      const ctx = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx);

      const project = new Project({
        compilerOptions: { allowJs: true, skipLibCheck: true },
        skipAddingFilesFromTsConfig: true,
      });
      const sf = project.addSourceFileAtPath(providerPath);

      const auroraImport = sf.getImportDeclaration(
        (d) => d.getModuleSpecifierValue() === '@aurora',
      );
      expect(auroraImport, '@aurora import must still exist').to.exist;

      const names = auroraImport!.getNamedImports().map((n) => n.getName());
      expect(names, 'AnonymousCurrentAccountAdapter must be removed from @aurora').to.not.include(
        'AnonymousCurrentAccountAdapter',
      );
      // Other names must be preserved
      expect(names).to.include('CurrentAccountService');
      expect(names).to.include('provideApollo');
    });

    it('keeps the @aurora import declaration (does NOT drop the whole import)', () => {
      const ctx = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx);

      const project = new Project({
        compilerOptions: { allowJs: true, skipLibCheck: true },
        skipAddingFilesFromTsConfig: true,
      });
      const sf = project.addSourceFileAtPath(providerPath);

      const auroraImport = sf.getImportDeclaration(
        (d) => d.getModuleSpecifierValue() === '@aurora',
      );
      expect(auroraImport, '@aurora import must survive the swap').to.exist;
    });
  });

  describe('second run — idempotency', () => {
    it('produces byte-identical output on re-run', () => {
      const ctx1 = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx1);
      const afterFirstRun = fs.readFileSync(providerPath, 'utf8');

      // Re-open a fresh Project (simulate a new invocation)
      const ctx2 = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx2);
      const afterSecondRun = fs.readFileSync(providerPath, 'utf8');

      expect(afterSecondRun).to.equal(afterFirstRun);
    });

    it('does NOT add a duplicate CurrentAccountIamAdapter import on re-run', () => {
      const ctx1 = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx1);

      const ctx2 = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx2);

      const project = new Project({
        compilerOptions: { allowJs: true, skipLibCheck: true },
        skipAddingFilesFromTsConfig: true,
      });
      const sf = project.addSourceFileAtPath(providerPath);

      const iamImports = sf
        .getImportDeclarations()
        .filter(
          (d) =>
            d.getModuleSpecifierValue() === './domains/admin/apps/iam/account/adapters',
        );
      expect(iamImports).to.have.length(1);
    });

    it('useClass stays CurrentAccountIamAdapter on second run', () => {
      const ctx1 = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx1);

      const ctx2 = buildContext(frontendDir);
      swapCurrentAccountAdapter(ctx2);

      const useClassText = findUseClassForProvider(
        ctx2.project,
        providerPath,
        'CurrentAccountService',
      );
      expect(useClassText).to.equal('CurrentAccountIamAdapter');
    });
  });

  describe('already-swapped file (partial idempotency scenarios)', () => {
    it('no-ops gracefully when useClass is already CurrentAccountIamAdapter', () => {
      // Write a file that already has CurrentAccountIamAdapter in place
      const alreadySwapped = `import {
  inject,
  provideAppInitializer,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import {
  AUTH_GUARD,
  AuthenticationAuroraAdapterService,
  authenticationPasswordGuard,
  AuthenticationService,
  CurrentAccountService,
  LangService,
  provideApollo,
  provideAuthenticatedInitializer,
  provideAuthentication,
  provideValidationMessages,
} from '@aurora';
import { CurrentAccountIamAdapter } from './domains/admin/apps/iam/account/adapters';
export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  provideAuthentication(),
  { provide: CurrentAccountService, useClass: CurrentAccountIamAdapter }
];
`;
      fs.writeFileSync(providerPath, alreadySwapped, 'utf8');

      const ctx = buildContext(frontendDir);
      // Should not throw
      expect(() => swapCurrentAccountAdapter(ctx)).to.not.throw();

      const project = new Project({
        compilerOptions: { allowJs: true, skipLibCheck: true },
        skipAddingFilesFromTsConfig: true,
      });
      const sf = project.addSourceFileAtPath(providerPath);

      // AnonymousCurrentAccountAdapter must NOT be in the file
      expect(sf.getFullText()).to.not.include('AnonymousCurrentAccountAdapter');

      // CurrentAccountIamAdapter import must appear exactly once
      const iamImports = sf
        .getImportDeclarations()
        .filter(
          (d) =>
            d.getModuleSpecifierValue() === './domains/admin/apps/iam/account/adapters',
        );
      expect(iamImports).to.have.length(1);
    });
  });
});
