/**
 * Behavior contract for `isMisplacedE2eSpec` — runs against the REAL predicate
 * exported from `./architecture-checkpoint.ts` (no re-implementation), so a
 * regression in the path rule makes this test fail.
 *
 * Runner: Node's built-in test runner (`node --test`) through `tsx` for the TS
 * source — the same lightweight pattern as `scripts/packager/**\/*.test.mjs`, no
 * new test dependency. Invoke via `pnpm test:hooks`.
 *
 * Pins the `test/acceptance/<bc>/` convention enforced by the architecture
 * checkpoint hook: a misplaced new `*.e2e-spec.ts` is nudged; a correctly placed
 * one (or the `app.e2e-spec.ts` scaffold at root) proceeds silently.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isMisplacedE2eSpec } from './architecture-checkpoint.ts';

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
