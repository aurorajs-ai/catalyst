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
// This template test executes DOWNSTREAM via `node --test` + tsx (pnpm
// test:hooks) on Node >= 20, not under this package's engines range — the
// node:test availability check does not apply to it.
// eslint-disable-next-line n/no-unsupported-features/node-builtins
import { describe, it } from 'node:test';

import { isHelperFunctionPath, isMisplacedE2eSpec } from './architecture-checkpoint.ts';

describe("architecture-checkpoint predicates", () => {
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
});
