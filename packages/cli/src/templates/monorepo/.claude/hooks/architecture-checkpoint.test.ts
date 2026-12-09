/**
 * Behavior contract for `isMisplacedE2eSpec` and `isHelperFunctionPath` —
 * runs against the REAL predicates exported from `./architecture-checkpoint.ts`
 * (no re-implementation), so a regression in the path rule makes this test fail.
 *
 * Runner: Node's built-in test runner (`node --test`) through `tsx` for the TS
 * source — the same lightweight pattern as `scripts/packager/**\/*.test.mjs`, no
 * new test dependency. Invoke via `pnpm test:hooks`.
 *
 * Pins the `test/acceptance/<bc>/` convention enforced by the architecture
 * checkpoint hook: a misplaced new `*.e2e-spec.ts` is nudged; a correctly placed
 * one (or the `app.e2e-spec.ts` scaffold at root) proceeds silently.
 *
 * Also pins the @app/**\/shared/functions\/*.function.ts advisory nudge: writing
 * a new helper function file surfaces the scope decision tree and the two-barrel
 * requirement.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import {
  classifyPath,
  isMisplacedE2eSpec,
  isUnitSpecPath,
  isHelperFunctionPath,
  isFrontendFrameworkPath,
  isVendoredUiPath,
  parseFrontendModulePath,
} from './architecture-checkpoint.ts';

describe('isMisplacedE2eSpec', () => {
  it('flags an e2e spec loose at the test/ root', () => {
    assert.equal(isMisplacedE2eSpec('backend/test/hub-app-provisioning.e2e-spec.ts'), true);
  });

  it('flags an e2e spec in an arbitrary subdir that is not acceptance/<bc>/', () => {
    assert.equal(isMisplacedE2eSpec('backend/test/integration/foo.e2e-spec.ts'), true);
  });

  it('flags an e2e spec directly under acceptance/ with no BC folder', () => {
    assert.equal(isMisplacedE2eSpec('backend/test/acceptance/foo.e2e-spec.ts'), true);
  });

  it('flags a folder that merely CONTAINS "acceptance" as a substring', () => {
    assert.equal(isMisplacedE2eSpec('backend/test/my-acceptance/foo.e2e-spec.ts'), true);
  });

  it('flags app.e2e-spec.ts when NOT at the test/ root', () => {
    assert.equal(isMisplacedE2eSpec('backend/test/sub/app.e2e-spec.ts'), true);
  });

  it('accepts an e2e spec under acceptance/<bc>/', () => {
    assert.equal(isMisplacedE2eSpec('backend/test/acceptance/hub/hub-app-provisioning.e2e-spec.ts'), false);
    assert.equal(isMisplacedE2eSpec('backend/test/acceptance/o-auth/oauth-bootstrap-seeder-idempotency.e2e-spec.ts'), false);
  });

  it('accepts a spec nested deeper under acceptance/<bc>/', () => {
    assert.equal(isMisplacedE2eSpec('backend/test/acceptance/hub/flows/foo.e2e-spec.ts'), false);
  });

  it('accepts the app.e2e-spec.ts scaffold at the test/ root', () => {
    assert.equal(isMisplacedE2eSpec('backend/test/app.e2e-spec.ts'), false);
  });

  it('works on absolute paths too (substring match)', () => {
    assert.equal(
      isMisplacedE2eSpec('/Users/dev/aurora/backend/test/foo.e2e-spec.ts'),
      true,
    );
    assert.equal(
      isMisplacedE2eSpec('/Users/dev/aurora/backend/test/acceptance/iam/foo.e2e-spec.ts'),
      false,
    );
  });

  it('ignores non-e2e files (only *.e2e-spec.ts is in scope)', () => {
    assert.equal(isMisplacedE2eSpec('backend/test/mocks/uuid.mock.ts'), false);
    assert.equal(isMisplacedE2eSpec('backend/src/@app/o-auth/foo.handler.ts'), false);
  });
});

describe('isHelperFunctionPath', () => {
  it('detects a *.function.ts under @app/**/shared/functions/', () => {
    assert.equal(
      isHelperFunctionPath(
        'backend/src/@app/hub/app/shared/functions/hub-validate-redirect-uri.function.ts',
      ),
      true,
    );
  });

  it('detects a deeper-nested *.function.ts under @app/**/shared/functions/', () => {
    assert.equal(
      isHelperFunctionPath(
        'backend/src/@app/o-auth/shared/functions/o-auth-safe-string-compare.function.ts',
      ),
      true,
    );
  });

  it('detects the path with absolute prefix (substring match)', () => {
    assert.equal(
      isHelperFunctionPath(
        '/Users/dev/aurora/backend/src/@app/hub/app/shared/functions/hub-foo.function.ts',
      ),
      true,
    );
  });

  it('does NOT flag a *.function.ts outside @app/**/shared/functions/', () => {
    assert.equal(
      isHelperFunctionPath(
        'backend/src/@app/o-auth/shared/services/token-retention.service.ts',
      ),
      false,
    );
  });

  it('does NOT flag a handler that happens to contain "function" in the path', () => {
    assert.equal(
      isHelperFunctionPath(
        'backend/src/@app/hub/app/application/create/hub-create-app.handler.ts',
      ),
      false,
    );
  });

  it('does NOT flag files outside @app/', () => {
    assert.equal(
      isHelperFunctionPath(
        'backend/src/@bridges/o-auth/application/adapters/validate-redirect-uri.ts',
      ),
      false,
    );
  });

  it('does NOT flag a spec file (advisory is for the impl, not the test)', () => {
    assert.equal(
      isHelperFunctionPath(
        'backend/src/@app/hub/app/shared/functions/hub-validate-redirect-uri.function.spec.ts',
      ),
      false,
    );
  });
});

describe('parseFrontendModulePath', () => {
  it('extracts bc + module from a file inside a module subdirectory', () => {
    assert.deepEqual(
      parseFrontendModulePath(
        'frontend/src/app/domains/admin/apps/iam/tag/features/tag-list.component.ts',
      ),
      { bc: 'iam', module: 'tag' },
    );
  });

  it('extracts bc + module from a file at the module root', () => {
    assert.deepEqual(
      parseFrontendModulePath('frontend/src/app/domains/admin/apps/iam/tag/tag.columns.ts'),
      { bc: 'iam', module: 'tag' },
    );
  });

  it('works on any domain, not just admin', () => {
    assert.deepEqual(
      parseFrontendModulePath(
        'frontend/src/app/domains/portal/apps/billing/invoice/features/invoice-list.component.ts',
      ),
      { bc: 'billing', module: 'invoice' },
    );
  });

  it('returns null for a BC-level file — that is not module territory', () => {
    // `apps/<bc>/<file>` has no module segment: iam.navigation.ts belongs to the
    // context, not to a module, and the CLI owns it wholesale.
    assert.equal(
      parseFrontendModulePath('frontend/src/app/domains/admin/apps/iam/iam.navigation.ts'),
      null,
    );
    assert.equal(
      parseFrontendModulePath('frontend/src/app/domains/admin/apps/iam/iam-icons.providers.ts'),
      null,
    );
  });

  it('returns null outside apps/', () => {
    assert.equal(
      parseFrontendModulePath('frontend/src/app/domains/admin/layout/site-header.ts'),
      null,
    );
    assert.equal(parseFrontendModulePath('frontend/src/@aurora/components/foo.ts'), null);
  });

  it('returns null for backend paths', () => {
    assert.equal(parseFrontendModulePath('backend/src/@app/iam/tag/tag.handler.ts'), null);
  });

  it('works on absolute paths (substring match)', () => {
    assert.deepEqual(
      parseFrontendModulePath(
        '/Users/dev/aurora/frontend/src/app/domains/admin/apps/iam/tag/index.ts',
      ),
      { bc: 'iam', module: 'tag' },
    );
  });

  it('returns null for a BC-wide shared/ or widgets/ folder — not module territory', () => {
    // `apps/<bc>/shared/` and `apps/<bc>/widgets/` are the frontend analogue of the
    // backend's `@app/<bc>/shared/functions/`: cross-module code for the context, not
    // an aggregate. Without this carve-out they classify as a hand-written MODULE and
    // the nudge tells you to "declare it in blueprint/<bc>/", which is nonsense for a
    // validator or a widget. Real folders today: iam/shared, iam/widgets,
    // o-auth/widgets.
    assert.equal(
      parseFrontendModulePath(
        'frontend/src/app/domains/admin/apps/iam/shared/validators/unique-phone.validator.ts',
      ),
      null,
    );
    assert.equal(
      parseFrontendModulePath('frontend/src/app/domains/admin/apps/o-auth/widgets/token-stat.ts'),
      null,
    );
  });

  it('still treats a hand-written MODULE as module territory', () => {
    // The carve-out must stay narrow: workbench, planner, report-catalog and the pivot
    // modules have no YAML either, but they ARE modules and the nudge is right for them.
    assert.deepEqual(
      parseFrontendModulePath(
        'frontend/src/app/domains/admin/apps/nested-bc/workbench/features/triage.page.ts',
      ),
      { bc: 'nested-bc', module: 'workbench' },
    );
    assert.deepEqual(
      parseFrontendModulePath(
        'frontend/src/app/domains/admin/apps/iam/role-account/index.ts',
      ),
      { bc: 'iam', module: 'role-account' },
    );
  });
});

describe('isVendoredUiPath', () => {
  it('detects a file under frontend/libs/ui/', () => {
    assert.equal(isVendoredUiPath('frontend/libs/ui/button/src/index.ts'), true);
  });

  it('detects it on an absolute path', () => {
    assert.equal(isVendoredUiPath('/Users/dev/aurora/frontend/libs/ui/sidebar/src/index.ts'), true);
  });

  it('does NOT flag application code', () => {
    assert.equal(
      isVendoredUiPath('frontend/src/app/domains/admin/apps/iam/tag/features/tag-list.component.ts'),
      false,
    );
  });

  it('does NOT flag a module subdirectory that happens to be named ui/', () => {
    // `apps/<bc>/<module>/ui/` is ordinary application code — 9 derive files live
    // in such folders. Only the vendored `frontend/libs/ui/` tree is Spartan's.
    assert.equal(
      isVendoredUiPath('frontend/src/app/domains/admin/apps/nested-bc/study/ui/delta-card.ts'),
      false,
    );
  });

  it('is anchored on frontend/ — a libs/ui/ elsewhere in the monorepo is NOT Spartan', () => {
    // Without the `frontend/` anchor this predicate would claim any `libs/ui/` in the
    // repo, including a future `packages/*/libs/ui/`. The sibling framework predicate
    // has an equivalent anti-collision test; this one pins the same property.
    assert.equal(isVendoredUiPath('packages/some-pkg/libs/ui/button/src/index.ts'), false);
    assert.equal(isVendoredUiPath('libs/ui/button/src/index.ts'), false);
  });
});

describe('isFrontendFrameworkPath', () => {
  it('detects a file under frontend/src/@aurora/', () => {
    assert.equal(isFrontendFrameworkPath('frontend/src/@aurora/components/foo/foo.component.ts'), true);
    assert.equal(isFrontendFrameworkPath('frontend/src/@aurora/composables/use-thing.ts'), true);
  });

  it('does NOT collide with the BACKEND @aurora layer', () => {
    // The hook already classifies `backend/src/@aurora/` as framework territory
    // with a different message. The two must never cross.
    assert.equal(isFrontendFrameworkPath('backend/src/@aurora/decorators/auth.decorator.ts'), false);
  });

  it('does NOT flag frontend application code', () => {
    assert.equal(
      isFrontendFrameworkPath('frontend/src/app/domains/admin/apps/iam/tag/index.ts'),
      false,
    );
  });

  it('works on an absolute path', () => {
    assert.equal(
      isFrontendFrameworkPath('/Users/dev/aurora/frontend/src/@aurora/pipes/format.pipe.ts'),
      true,
    );
  });
});

/**
 * `classifyPath` decides WHICH advice the model receives. Two of its branches probe
 * the filesystem for `blueprint/<bc>/<name>.module.yaml` — one per stack — and that probe
 * is the difference between "the CLI owns this, edit the YAML and regenerate" and
 * "this is hand-written, place it as you see fit".
 *
 * The regex predicates above are pure and were already covered; this suite covers the
 * decision that USES them, against a fixture tree. It exists to catch the three ways
 * the probe can break without any other test noticing: swapping `bc` and `module` in
 * the path join, inverting the existence check, and resolving `projectDir` wrongly —
 * all of which leave the hook running and silently reverse its advice.
 */
let root: string;

before(() => {
  root = mkdtempSync(join(tmpdir(), 'classify-path-'));

  // A bounded context whose modules ARE declared: iam/tag and iam/role.
  mkdirSync(join(root, 'blueprint', 'iam'), { recursive: true });
  writeFileSync(join(root, 'blueprint', 'iam', 'tag.module.yaml'), 'moduleName: tag\n');
  writeFileSync(join(root, 'blueprint', 'iam', 'role.module.yaml'), 'moduleName: role\n');

  // A bounded context directory that exists and holds YAMLs, but not for every folder —
  // this is what separates a hand-written flow from an unknown path on the backend side.
  mkdirSync(join(root, 'blueprint', 'o-auth'), { recursive: true });
  writeFileSync(join(root, 'blueprint', 'o-auth', 'client.module.yaml'), 'moduleName: client\n');

  // A bounded context holding only a file with the retired suffix: it must not count as a module.
  mkdirSync(join(root, 'blueprint', 'legacy'), { recursive: true });
  writeFileSync(join(root, 'blueprint', 'legacy', 'thing.aurora.yaml'), 'moduleName: thing\n');
});

after(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('classifyPath — frontend', () => {
  it('classifies a module WITH a matching YAML as generated territory', () => {
    assert.deepEqual(
      classifyPath('frontend/src/app/domains/admin/apps/iam/tag/features/tag-list.component.ts', root),
      { kind: 'frontend-generated', bc: 'iam', module: 'tag' },
    );
  });

  it('classifies a module WITHOUT a matching YAML as hand-written', () => {
    assert.deepEqual(
      classifyPath(
        'frontend/src/app/domains/admin/apps/nested-bc/workbench/features/triage.page.ts',
        root,
      ),
      { kind: 'frontend-hand-written', bc: 'nested-bc', module: 'workbench' },
    );
  });

  it('probes blueprint/<bc>/<module>.yaml — NOT blueprint/<module>/<bc>.yaml', () => {
    // Pins the argument order. With `bc` and `module` swapped the lookup would target
    // `blueprint/tag/iam.module.yaml`, which never exists, so EVERY module would come back
    // hand-written and the model would be told to place generated files by hand.
    // `apps/tag/iam/` is the mirror image and must NOT resolve to a real YAML.
    assert.equal(
      classifyPath('frontend/src/app/domains/admin/apps/tag/iam/index.ts', root).kind,
      'frontend-hand-written',
    );
  });

  it('sends vendored Spartan and the framework layer to their own territories', () => {
    assert.deepEqual(classifyPath('frontend/libs/ui/button/src/index.ts', root), {
      kind: 'frontend-vendored-ui',
    });
    assert.deepEqual(classifyPath('frontend/src/@aurora/pipes/format.pipe.ts', root), {
      kind: 'frontend-framework',
    });
  });

  it('never classifies a frontend path as a BACKEND territory', () => {
    // The two `@aurora` layers are different layers on different stacks.
    assert.equal(
      classifyPath('frontend/src/@aurora/components/foo.component.ts', root).kind,
      'frontend-framework',
    );
    assert.equal(
      classifyPath('backend/src/@aurora/decorators/auth.decorator.ts', root).kind,
      'backend-framework',
    );
  });
});

describe('classifyPath — backend', () => {
  it('classifies an aggregate WITH a matching YAML', () => {
    assert.deepEqual(
      classifyPath('backend/src/@app/iam/tag/application/create/create-tag.handler.ts', root),
      { kind: 'backend-aggregate', bc: 'iam', aggregate: 'tag' },
    );
  });

  it('classifies a folder with no YAML, in a BC that has others, as a hand-written flow', () => {
    assert.deepEqual(
      classifyPath('backend/src/@app/o-auth/oauth-flows/controllers/token.controller.ts', root),
      { kind: 'backend-hand-written-flow', bc: 'o-auth', flow: 'oauth-flows', layer: 'app' },
    );
  });

  it('probes blueprint/<bc>/<aggregate>.yaml — NOT blueprint/<aggregate>/<bc>.yaml', () => {
    // Same argument-order guard as the frontend branch.
    assert.equal(
      classifyPath('backend/src/@app/tag/iam/application/foo.handler.ts', root).kind,
      'unknown',
    );
  });

  it('does not treat a file with the retired .aurora.yaml suffix as a module', () => {
    assert.equal(
      classifyPath('backend/src/@app/legacy/thing/application/foo.handler.ts', root).kind,
      'unknown',
    );
  });

  it('classifies bridges and the backend framework layer', () => {
    assert.deepEqual(classifyPath('backend/src/@bridges/iam/foo.port.ts', root), {
      kind: 'backend-cross-bc',
    });
    assert.deepEqual(classifyPath('backend/src/@aurora/modules/lang/lang.service.ts', root), {
      kind: 'backend-framework',
    });
  });

  it('falls back to unknown for a BC directory that does not exist at all', () => {
    assert.equal(
      classifyPath('backend/src/@app/nonexistent-bc/thing/foo.handler.ts', root).kind,
      'unknown',
    );
  });
});

describe('isUnitSpecPath', () => {
  it('exempts a unit spec beside its subject under backend/src/', () => {
    assert.equal(
      isUnitSpecPath(
        'backend/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.spec.ts',
      ),
      true,
    );
  });

  it('exempts a unit spec inside a frontend module', () => {
    assert.equal(
      isUnitSpecPath('frontend/src/app/domains/admin/apps/iam/user/user-list.component.spec.ts'),
      true,
    );
  });

  it('works on absolute paths (substring match)', () => {
    assert.equal(
      isUnitSpecPath('/Users/x/repo/backend/src/@aurora/modules/lang/lang.service.spec.ts'),
      true,
    );
  });

  it('does NOT exempt an e2e spec — that stays under the placement gate', () => {
    assert.equal(isUnitSpecPath('backend/test/user.e2e-spec.ts'), false);
    assert.equal(isUnitSpecPath('backend/src/@app/iam/user/user.e2e-spec.ts'), false);
  });

  it('does NOT exempt the implementation file the spec covers', () => {
    assert.equal(
      isUnitSpecPath('backend/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.ts'),
      false,
    );
  });

  it('does NOT exempt a spec outside a src/ tree (e.g. a tooling test)', () => {
    assert.equal(isUnitSpecPath('scripts/packager/build.spec.ts'), false);
  });
});
