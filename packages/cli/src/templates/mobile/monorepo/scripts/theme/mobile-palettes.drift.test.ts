import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { generate, PALETTES_CSS, PALETTES_TS, WEB_STYLES } from './mobile-palettes.ts';

// HR-ARTIFACTS-001: the generated palettes are tracked, so CI regenerates them and fails on any
// difference. CI runs this file when `frontend/src/styles.css` or `mobile/src/themes/**` changes.
describe('mobile palettes drift', () => {
  const regenerated = generate(readFileSync(WEB_STYLES, 'utf8'));

  it('the committed Ionic palettes match the web palettes', () => {
    assert.equal(
      readFileSync(PALETTES_CSS, 'utf8'),
      regenerated.css,
      'frontend/src/styles.css changed and the mobile palettes were not regenerated: run `pnpm theme:mobile`',
    );
  });

  it('the committed palette ids match the web palettes', () => {
    assert.equal(
      readFileSync(PALETTES_TS, 'utf8'),
      regenerated.ts,
      'a web palette was added or removed and the mobile palette ids were not regenerated: run `pnpm theme:mobile`',
    );
  });
});
