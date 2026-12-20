/**
 * Judgment Day round 1 (Security LOW, hardening): `catalyst origin ignore`
 * writes a literal marker line (`src/origin/domain/actions.ts::getIgnoredMarker`),
 * one per file extension. `isFileContentIgnored`
 * (`src/generator/engine/ignored-file.ts`) recognizes it by comparing a
 * SHA-1 hash against `FILE_TAGS` (`src/generator/domain/config.ts`) — a
 * SEPARATE, hand-kept copy of the same fact. If the two ever drift (someone
 * edits the marker text without updating its hash, or vice versa),
 * `catalyst origin ignore` keeps writing a marker the generator no longer
 * recognizes — the opt-out fails OPEN, silently, with no error anywhere: the
 * file goes back to being overwritten on the next `catalyst generate`.
 *
 * This test re-derives `sha1(marker)` from the REAL `getIgnoredMarker`
 * function (not a hand-copied literal) and pins it against `FILE_TAGS`, per
 * extension, so a drift in either file fails this test immediately instead
 * of surfacing as a silently-broken ignore.
 */

import { expect } from 'chai';

import { FILE_TAGS } from '../../../src/generator/domain/config.ts';
import { sha1 } from '../../../src/generator/engine/lock-file.ts';
import { getIgnoredMarker } from '../../../src/origin/domain/actions.ts';

describe('ignored-file marker text ↔ FILE_TAGS SHA-1 digest round trip', () => {
  it('the DEFAULT marker (// ignored file, .ts and everything unmapped) hashes to FILE_TAGS.ignoredFile', () => {
    const marker = getIgnoredMarker('some-file.ts');

    expect(marker).to.equal('// ignored file');
    expect(sha1(marker)).to.equal(FILE_TAGS.ignoredFile);
  });

  it('the .graphql marker (# ignored file) hashes to FILE_TAGS.ignoredGraphQLFile', () => {
    const marker = getIgnoredMarker('some-file.graphql');

    expect(marker).to.equal('# ignored file');
    expect(sha1(marker)).to.equal(FILE_TAGS.ignoredGraphQLFile);
  });

  it('the .html marker (<!-- ignored file -->) hashes to FILE_TAGS.ignoredHtmlFile', () => {
    const marker = getIgnoredMarker('some-file.html');

    expect(marker).to.equal('<!-- ignored file -->');
    expect(sha1(marker)).to.equal(FILE_TAGS.ignoredHtmlFile);
  });

  it('the .htm marker resolves to the SAME text and hash as .html (both share ignoredHtmlFile)', () => {
    const marker = getIgnoredMarker('some-file.htm');

    expect(marker).to.equal('<!-- ignored file -->');
    expect(sha1(marker)).to.equal(FILE_TAGS.ignoredHtmlFile);
  });

  it('extension matching is case-insensitive, matching getIgnoredMarker\'s own toLowerCase()', () => {
    expect(sha1(getIgnoredMarker('SOME-FILE.GRAPHQL'))).to.equal(FILE_TAGS.ignoredGraphQLFile);
  });
});
