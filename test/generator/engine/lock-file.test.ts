import { expect } from 'chai';

import {
  extractPreservationRegions,
  hashRegionBodies,
  mergePreservationRegions,
  normalizeRegionBody,
  sha1,
  sha1WithPreservation,
  stripPreservationRegions,
} from '../../../src/generator/engine/lock-file.js';

describe('lock-file — preservation regions', () => {
  describe('extractPreservationRegions', () => {
    it('returns empty map for content without regions', () => {
      const out = extractPreservationRegions('<div>plain html</div>');
      expect(out.size).to.equal(0);
    });

    it('extracts a single HTML region', () => {
      const content =
        '<!-- #region AURORA:FORM-FIELDS-START -->body<!-- #endregion AURORA:FORM-FIELDS-END -->';
      const out = extractPreservationRegions(content);
      expect(out.size).to.equal(1);
      expect(out.get('FORM-FIELDS')).to.equal('body');
    });

    it('extracts multiple regions with different names', () => {
      const content = [
        '<!-- #region AURORA:FORM-FIELDS-START -->A<!-- #endregion AURORA:FORM-FIELDS-END -->',
        '<!-- #region AURORA:VALIDATORS-START -->B<!-- #endregion AURORA:VALIDATORS-END -->',
      ].join('\n');
      const out = extractPreservationRegions(content);
      expect(out.get('FORM-FIELDS')).to.equal('A');
      expect(out.get('VALIDATORS')).to.equal('B');
    });

    it('ignores lowercase region names', () => {
      const content =
        '<!-- #region AURORA:form-fields-START -->x<!-- #endregion AURORA:form-fields-END -->';
      const out = extractPreservationRegions(content);
      expect(out.size).to.equal(0);
    });

    it('ignores underscores in region names', () => {
      const content =
        '<!-- #region AURORA:FORM_FIELDS-START -->x<!-- #endregion AURORA:FORM_FIELDS-END -->';
      const out = extractPreservationRegions(content);
      expect(out.size).to.equal(0);
    });

    it('ignores double dashes in region names', () => {
      const content =
        '<!-- #region AURORA:FORM--FIELDS-START -->x<!-- #endregion AURORA:FORM--FIELDS-END -->';
      const out = extractPreservationRegions(content);
      expect(out.size).to.equal(0);
    });

    it('ignores multi-line markers (both START and END)', () => {
      const content = [
        '<!--',
        '  #region AURORA:FORM-FIELDS-START',
        '-->',
        'body',
        '<!--',
        '  #endregion AURORA:FORM-FIELDS-END',
        '-->',
      ].join('\n');
      const out = extractPreservationRegions(content);
      expect(out.size).to.equal(0);
    });

    it('tolerates multiple internal spaces', () => {
      const content =
        '<!--  #region  AURORA:FORM-FIELDS-START  -->x<!--  #endregion  AURORA:FORM-FIELDS-END  -->';
      const out = extractPreservationRegions(content);
      expect(out.get('FORM-FIELDS')).to.equal('x');
    });

    it('tolerates tabs as internal whitespace', () => {
      const content =
        '<!--\t#region\tAURORA:FORM-FIELDS-START\t-->y<!--\t#endregion\tAURORA:FORM-FIELDS-END\t-->';
      const out = extractPreservationRegions(content);
      expect(out.get('FORM-FIELDS')).to.equal('y');
    });

    it('throws Inconsistent marker when #region + -END', () => {
      const content = '<!-- #region AURORA:FOO-END -->';
      expect(() => extractPreservationRegions(content)).to.throw(
        /Inconsistent marker: #region must end with -START/,
      );
    });

    it('throws Inconsistent marker when #endregion + -START', () => {
      const content = '<!-- #endregion AURORA:FOO-START -->';
      expect(() => extractPreservationRegions(content)).to.throw(
        /Inconsistent marker: #endregion must end with -END/,
      );
    });

    it('throws Unmatched START when no END', () => {
      const content = [
        'line1',
        '<!-- #region AURORA:FOO-START -->',
        'body',
      ].join('\n');
      expect(() => extractPreservationRegions(content)).to.throw(
        /Unmatched START: FOO at line 2/,
      );
    });

    it('throws Unmatched END when no START', () => {
      const content = [
        'line1',
        '<!-- #endregion AURORA:FOO-END -->',
      ].join('\n');
      expect(() => extractPreservationRegions(content)).to.throw(
        /Unmatched END: FOO at line 2/,
      );
    });

    it('throws Mismatched END when names disagree', () => {
      const content =
        '<!-- #region AURORA:FOO-START -->x<!-- #endregion AURORA:BAR-END -->';
      expect(() => extractPreservationRegions(content)).to.throw(
        /Mismatched END: expected FOO, found BAR/,
      );
    });

    it('throws Nested regions not supported', () => {
      const content =
        '<!-- #region AURORA:OUTER-START --><!-- #region AURORA:INNER-START -->x<!-- #endregion AURORA:INNER-END --><!-- #endregion AURORA:OUTER-END -->';
      expect(() => extractPreservationRegions(content)).to.throw(
        /Nested regions not supported \(OUTER, INNER\)/,
      );
    });

    it('reads a marker embedded inside a TypeScript template string', () => {
      const tsFile = [
        '@Component({',
        '  template: `<div>',
        '    <!-- #region AURORA:FORM-FIELDS-START -->',
        '    <input />',
        '    <!-- #endregion AURORA:FORM-FIELDS-END -->',
        '  </div>`,',
        '})',
      ].join('\n');
      const out = extractPreservationRegions(tsFile);
      expect(out.has('FORM-FIELDS')).to.equal(true);
      expect(out.get('FORM-FIELDS')).to.include('<input />');
    });
  });

  describe('stripPreservationRegions', () => {
    it('returns identical content when no regions', () => {
      const content = '<div>plain</div>';
      expect(stripPreservationRegions(content)).to.equal(content);
    });

    it('empties the body but keeps START/END markers', () => {
      const content =
        '<!-- #region AURORA:FOO-START -->body<!-- #endregion AURORA:FOO-END -->';
      const stripped = stripPreservationRegions(content);
      expect(stripped).to.include('AURORA:FOO-START');
      expect(stripped).to.include('AURORA:FOO-END');
      expect(stripped).to.not.include('body');
    });
  });

  describe('sha1WithPreservation', () => {
    it('returns same hash for same skeleton with different region bodies', () => {
      const a =
        'pre<!-- #region AURORA:FOO-START -->body-A<!-- #endregion AURORA:FOO-END -->post';
      const b =
        'pre<!-- #region AURORA:FOO-START -->body-B<!-- #endregion AURORA:FOO-END -->post';
      expect(sha1WithPreservation(a)).to.equal(sha1WithPreservation(b));
    });

    it('returns different hashes when skeleton differs', () => {
      const a =
        'preA<!-- #region AURORA:FOO-START -->x<!-- #endregion AURORA:FOO-END -->';
      const b =
        'preB<!-- #region AURORA:FOO-START -->x<!-- #endregion AURORA:FOO-END -->';
      expect(sha1WithPreservation(a)).to.not.equal(sha1WithPreservation(b));
    });

    it('returns different hashes when region name is renamed', () => {
      const a =
        '<!-- #region AURORA:FOO-START -->x<!-- #endregion AURORA:FOO-END -->';
      const b =
        '<!-- #region AURORA:BAR-START -->x<!-- #endregion AURORA:BAR-END -->';
      expect(sha1WithPreservation(a)).to.not.equal(sha1WithPreservation(b));
    });

    it('equals plain sha1 for files without regions (backward compat)', () => {
      const content = '<div>no regions here</div>\n';
      expect(sha1WithPreservation(content)).to.equal(sha1(content));
    });
  });

  describe('normalizeRegionBody', () => {
    it('converts CRLF to LF', () => {
      expect(normalizeRegionBody('a\r\nb\r\nc')).to.equal('a\nb\nc');
    });

    it('trims trailing whitespace and newlines', () => {
      expect(normalizeRegionBody('body   \n\n')).to.equal('body');
      expect(normalizeRegionBody('body\t\r\n')).to.equal('body');
    });
  });

  describe('hashRegionBodies', () => {
    it('produces the same hash for CRLF and LF bodies', () => {
      const lf =
        '<!-- #region AURORA:FOO-START -->a\nb<!-- #endregion AURORA:FOO-END -->';
      const crlf =
        '<!-- #region AURORA:FOO-START -->a\r\nb<!-- #endregion AURORA:FOO-END -->';
      const hLf = hashRegionBodies(lf);
      const hCrlf = hashRegionBodies(crlf);
      expect(hLf.FOO).to.equal(hCrlf.FOO);
    });

    it('ignores trailing whitespace in the hash', () => {
      const plain =
        '<!-- #region AURORA:FOO-START -->body<!-- #endregion AURORA:FOO-END -->';
      const padded =
        '<!-- #region AURORA:FOO-START -->body   \n\n<!-- #endregion AURORA:FOO-END -->';
      expect(hashRegionBodies(plain).FOO).to.equal(hashRegionBodies(padded).FOO);
    });

    it('produces a stable hash for an empty body', () => {
      const content =
        '<!-- #region AURORA:FOO-START --><!-- #endregion AURORA:FOO-END -->';
      const h = hashRegionBodies(content);
      expect(h.FOO).to.equal(sha1(''));
    });
  });

  describe('mergePreservationRegions', () => {
    it('preserves all existing bodies when priorHashes is absent', () => {
      const existing =
        'skel<!-- #region AURORA:FOO-START -->custom<!-- #endregion AURORA:FOO-END -->tail';
      const next =
        'skel<!-- #region AURORA:FOO-START -->tmpl<!-- #endregion AURORA:FOO-END -->tail';
      const result = mergePreservationRegions(next, existing);
      expect(result.content).to.include('custom');
      expect(result.content).to.not.include('tmpl');
      expect(result.preserved).to.deep.equal(['FOO']);
      expect(result.updated).to.deep.equal([]);
      expect(result.dropped).to.deep.equal([]);
    });

    it('updates body with newContent when hash matches priorHash', () => {
      const existing =
        '<!-- #region AURORA:FOO-START -->orig<!-- #endregion AURORA:FOO-END -->';
      const next =
        '<!-- #region AURORA:FOO-START -->improved<!-- #endregion AURORA:FOO-END -->';
      const priorHashes = { FOO: sha1(normalizeRegionBody('orig')) };
      const result = mergePreservationRegions(next, existing, priorHashes);
      expect(result.content).to.include('improved');
      expect(result.updated).to.deep.equal(['FOO']);
      expect(result.preserved).to.deep.equal([]);
    });

    it('preserves body byte-for-byte when hash does not match priorHash', () => {
      const existing =
        '<!-- #region AURORA:FOO-START -->MINE<!-- #endregion AURORA:FOO-END -->';
      const next =
        '<!-- #region AURORA:FOO-START -->tmpl<!-- #endregion AURORA:FOO-END -->';
      const priorHashes = { FOO: 'sha1:stale-value-that-does-not-match' };
      const result = mergePreservationRegions(next, existing, priorHashes);
      expect(result.content).to.include('MINE');
      expect(result.content).to.not.include('tmpl');
      expect(result.preserved).to.deep.equal(['FOO']);
    });

    it('reports dropped regions that exist only in existingContent', () => {
      const existing =
        '<!-- #region AURORA:GONE-START -->old<!-- #endregion AURORA:GONE-END -->';
      const next = 'plain';
      const result = mergePreservationRegions(next, existing);
      expect(result.dropped).to.deep.equal(['GONE']);
      expect(result.content).to.equal('plain');
    });

    it('keeps new body when a region is only in newContent', () => {
      const existing = 'plain';
      const next =
        '<!-- #region AURORA:NEW-START -->fresh<!-- #endregion AURORA:NEW-END -->';
      const result = mergePreservationRegions(next, existing);
      expect(result.content).to.include('fresh');
      expect(result.preserved).to.deep.equal([]);
      expect(result.updated).to.deep.equal([]);
      expect(result.dropped).to.deep.equal([]);
    });

    it('preserves CRLF line endings from disk byte-for-byte', () => {
      const existing =
        '<!-- #region AURORA:FOO-START -->line1\r\nline2<!-- #endregion AURORA:FOO-END -->';
      const next =
        '<!-- #region AURORA:FOO-START -->line1\nline2<!-- #endregion AURORA:FOO-END -->';
      const result = mergePreservationRegions(next, existing);
      expect(result.content).to.include('line1\r\nline2');
    });

    it('handles a mix of preserved, updated and dropped regions', () => {
      const existing = [
        '<!-- #region AURORA:KEEP-START -->MINE<!-- #endregion AURORA:KEEP-END -->',
        '<!-- #region AURORA:UPDATE-START -->orig<!-- #endregion AURORA:UPDATE-END -->',
        '<!-- #region AURORA:GONE-START -->old<!-- #endregion AURORA:GONE-END -->',
      ].join('\n');
      const next = [
        '<!-- #region AURORA:KEEP-START -->tmpl-keep<!-- #endregion AURORA:KEEP-END -->',
        '<!-- #region AURORA:UPDATE-START -->improved<!-- #endregion AURORA:UPDATE-END -->',
      ].join('\n');
      const priorHashes = {
        KEEP: 'sha1:unmatched',
        UPDATE: sha1(normalizeRegionBody('orig')),
      };
      const result = mergePreservationRegions(next, existing, priorHashes);
      expect(result.content).to.include('MINE');
      expect(result.content).to.include('improved');
      expect(result.preserved).to.deep.equal(['KEEP']);
      expect(result.updated).to.deep.equal(['UPDATE']);
      expect(result.dropped).to.deep.equal(['GONE']);
    });
  });
});
