/**
 * DRIFT-GUARD: the scaffold `use-aggregate-shell.ts` MUST accept and forward
 * an optional `headers` argument from `save()` to `detail.create/update`.
 *
 * Why this exists: the generated i18n detail component emits a 3-argument
 * call — `this.shell.save(value, this.mode(), { 'Content-Language': … })` —
 * and the frontend compile-check ambient (`typecheck-rendered-frontend.ts`)
 * declares the 3-arg signature accordingly. If the SHIPPED scaffold stays
 * 2-arg, a freshly-scaffolded project does not compile its first i18n module
 * (TS2554) while the compile-check stays green against the ambient fiction.
 * Caught by judgment-day on PR #13: the consumer got the fix (point 3a) but
 * the scaffold was never mirrored.
 *
 * Content drift-guard over the scaffold read from disk (the runtime behavior
 * is unit-tested in the consumer's `use-aggregate-shell.spec.ts`).
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const SCAFFOLD_PATH = join(
  TEST_DIR,
  '../../../src/templates/frontend/application/src/@aurora/composables/presets/use-aggregate-shell.ts',
);

describe('frontend scaffold — useAggregateShell.save forwards headers (i18n writes)', () => {
  const scaffold = readFileSync(SCAFFOLD_PATH, 'utf8');

  it('save() accepts the optional headers argument (matches the compile-check ambient)', () => {
    expect(scaffold).to.match(
      /async function save\(\s*value: T,\s*mode: 'edit' \| 'new',\s*headers\?: Record<string, string>,?\s*\)/,
    );
  });

  it('forwards headers to both detail.create and detail.update', () => {
    // static-graphql-documents (R1 follow-up): detail.create/update are now
    // optional (excludedOperations: create/updateById) — the non-null
    // assertion is safe here because `save()` guards for their absence just
    // above this call (throws before reaching it) — see the runtime guard
    // test in the consumer's use-aggregate-shell.spec.ts.
    expect(scaffold).to.include('detail.create!(payload, headers)');
    expect(scaffold).to.include('detail.update!(payload, headers)');
  });
});
