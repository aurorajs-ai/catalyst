/**
 * Sync-drift mitigation for the hand-maintained `@aurorajs.dev/core-back`
 * ambient stub used by the typecheck harness (fresh-context review finding
 * #5 on emit-embedded-i18n-locale-validation).
 *
 * `test/helpers/typecheck-rendered.ts` declares `CoreI18nEmbeddedService` by
 * hand, copied from the real class in the sibling `aurora-core-back` repo.
 * There is no automated mechanism keeping the two in sync — and this test
 * does NOT read the sibling repo either (that would make CI depend on a
 * repo outside this one, and cross-repo file paths are dev-machine-specific
 * — not something to bake into a test assertion). What it DOES do: pin the
 * stub's method names against a hardcoded list. If someone renames, adds, or
 * removes a method on the stub WITHOUT a conscious decision, this test
 * breaks — forcing them to open the class's doc-comment (which names the
 * authoritative source path and the sync rule) instead of silently drifting
 * the stub out of step with the real service.
 *
 * This is a cheap, non-cross-repo tripwire, not a real drift detector: a
 * change that edits the stub AND this hardcoded list together in the same
 * (mistaken) way would still pass. It only catches accidental/partial edits.
 */

import { expect } from 'chai';
import { Project, SyntaxKind } from 'ts-morph';

import { CORE_BACK_AMBIENT } from '../../helpers/typecheck-rendered.js';

/**
 * Method names on the REAL `CoreI18nEmbeddedService`
 * (aurora-core-back/src/domain/services/core-i18n-embedded.service.ts),
 * cross-checked at authoring time. Update this list AND the ambient stub
 * together whenever the real service's public surface changes.
 */
const EXPECTED_METHOD_NAMES = [
  'assertActiveLocales',
  'computeSearchText',
  'computeTranslatedLocales',
  'resolveLabel',
];

describe('ambient stub sync tripwire — CoreI18nEmbeddedService (typecheck harness)', () => {
  it('the stub declares exactly the expected method names, in a stable set', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const sourceFile = project.createSourceFile('/ambient.d.ts', CORE_BACK_AMBIENT);

    const moduleDecl = sourceFile
      .getDescendantsOfKind(SyntaxKind.ModuleDeclaration)
      .find((m) => m.getName() === "'@aurorajs.dev/core-back'");
    expect(moduleDecl, "declare module '@aurorajs.dev/core-back' not found in stub").to.exist;

    const classDecl = moduleDecl!
      .getDescendantsOfKind(SyntaxKind.ClassDeclaration)
      .find((c) => c.getName() === 'CoreI18nEmbeddedService');
    expect(classDecl, 'CoreI18nEmbeddedService class not found in stub').to.exist;

    const methodNames = classDecl!.getMethods().map((m) => m.getName());

    expect(new Set(methodNames)).to.deep.equal(new Set(EXPECTED_METHOD_NAMES));
  });
});
