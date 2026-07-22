/**
 * BLOCKING fix (fresh-context review of emit-embedded-i18n-locale-validation):
 * `CoreI18nEmbeddedService` is injected by every embedded-i18n write handler
 * this change emits, but no NestJS module in the generated dependency graph
 * ever registered it as a provider — the scaffold `SharedModule`
 * (`src/templates/backend/application/src/@aurora/shared.module.ts`, a plain
 * `.ts` file copied VERBATIM into freshly-generated projects, never an
 * `.eta` codegen template) only registered `CoreAddI18nConstraintService` /
 * `CoreGetContentLanguageObjectService` / the two lang ports. `core-back`
 * only marks the service `@Injectable()` (no module of its own), and every
 * generated `<bc>.module.ts` only imports `SharedModule`. Any regenerated
 * embedded-i18n aggregate would boot into:
 *
 *   Nest can't resolve dependencies of the XxxHandler (..., ?). Please make
 *   sure that the CoreI18nEmbeddedService at index [n] is available in the
 *   SharedModule context.
 *
 * This is a compile-adjacent structural check on the scaffold's ACTUAL file
 * content (read from disk, never re-typed by hand) — cheapest content
 * assertion, mirroring the "read scaffold from disk" convention of
 * `lang-service-scaffold-panel.test.ts` (frontend) without pulling in a full
 * ambient-stub typecheck harness, since backend scaffolds have none yet.
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Project, SyntaxKind } from 'ts-morph';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const SCAFFOLD_PATH = join(
  TEST_DIR,
  '../../../src/templates/backend/application/src/@aurora/shared.module.ts',
);

describe('backend scaffold — SharedModule registers CoreI18nEmbeddedService (release-blocking DI fix)', () => {
  const source = readFileSync(SCAFFOLD_PATH, 'utf8');
  const project = new Project({ useInMemoryFileSystem: true });
  const sourceFile = project.createSourceFile('/shared.module.ts', source);

  it('imports CoreI18nEmbeddedService from @aurorajs.dev/core-back', () => {
    const coreBackImport = sourceFile
      .getImportDeclarations()
      .find((d) => d.getModuleSpecifierValue() === '@aurorajs.dev/core-back');

    expect(coreBackImport, "no import from '@aurorajs.dev/core-back' found").to.exist;

    const namedImports = coreBackImport!.getNamedImports().map((ni) => ni.getName());
    expect(namedImports).to.include('CoreI18nEmbeddedService');
  });

  it('registers CoreI18nEmbeddedService as a provider in @Module({ providers: [...] })', () => {
    const moduleDecorator = sourceFile
      .getClassOrThrow('SharedModule')
      .getDecoratorOrThrow('Module');
    const decoratorArg = moduleDecorator.getArguments()[0];
    const providersProp = decoratorArg
      .asKindOrThrow(SyntaxKind.ObjectLiteralExpression)
      .getPropertyOrThrow('providers');
    const providersText = providersProp.getText();

    expect(providersText).to.contain('CoreI18nEmbeddedService');
  });

  it('exports CoreI18nEmbeddedService in @Module({ exports: [...] })', () => {
    const moduleDecorator = sourceFile
      .getClassOrThrow('SharedModule')
      .getDecoratorOrThrow('Module');
    const decoratorArg = moduleDecorator.getArguments()[0];
    const exportsProp = decoratorArg
      .asKindOrThrow(SyntaxKind.ObjectLiteralExpression)
      .getPropertyOrThrow('exports');
    const exportsText = exportsProp.getText();

    expect(exportsText).to.contain('CoreI18nEmbeddedService');
  });
});
