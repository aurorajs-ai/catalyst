import { expect } from 'chai';

import {
  getSchemaPath,
  HEADER_TO_SCHEMA_MAP,
  mergeRequiredHeaders,
  parseBooleanValue,
  PROPERTY_HEADERS,
  REMOVED_PROPERTY_COLUMNS,
  RENAMED_PROPERTY_COLUMNS,
  renamedHeaders,
  REQUIRED_PROPERTY_COLUMNS,
  retiredHeaderIndexes,
  sheetControlledHeaders,
  toA1Column,
} from '../../../src/sheets/domain/types.js';

describe('types', () => {
  describe('getSchemaPath', () => {
    it('returns mapped value for known headers', () => {
      expect(getSchemaPath('hasAuth')).to.equal('hasOAuth');
    });

    it('returns all mapped values correctly', () => {
      for (const [header, schemaPath] of Object.entries(HEADER_TO_SCHEMA_MAP)) {
        expect(getSchemaPath(header)).to.equal(schemaPath);
      }
    });

    it('returns identity for unknown headers', () => {
      expect(getSchemaPath('moduleName')).to.equal('moduleName');
      expect(getSchemaPath('description')).to.equal('description');
      expect(getSchemaPath('unknownField')).to.equal('unknownField');
    });
  });

  describe('parseBooleanValue', () => {
    it('returns true for "TRUE"', () => {
      expect(parseBooleanValue('TRUE')).to.equal(true);
    });

    it('returns true for "true" (case insensitive)', () => {
      expect(parseBooleanValue('true')).to.equal(true);
    });

    it('returns true for checkmark character', () => {
      expect(parseBooleanValue('\u2713')).to.equal(true);
    });

    it('returns false for empty string', () => {
      expect(parseBooleanValue('')).to.equal(false);
    });

    it('returns false for undefined', () => {
      // eslint-disable-next-line unicorn/no-useless-undefined
      expect(parseBooleanValue(undefined)).to.equal(false);
    });

    it('returns false for "FALSE"', () => {
      expect(parseBooleanValue('FALSE')).to.equal(false);
    });

    it('returns false for arbitrary string', () => {
      expect(parseBooleanValue('yes')).to.equal(false);
      expect(parseBooleanValue('no')).to.equal(false);
    });

    it('handles whitespace around value', () => {
      expect(parseBooleanValue('  TRUE  ')).to.equal(true);
      expect(parseBooleanValue('  \u2713  ')).to.equal(true);
    });
  });

  describe('toA1Column', () => {
    it('maps the single-letter range', () => {
      expect(toA1Column(1)).to.equal('A');
      expect(toA1Column(26)).to.equal('Z');
    });

    // The grid outgrew one letter: the property sheet now carries more than 26
    // columns, and `String.fromCodePoint(64 + 28)` is punctuation, not a column.
    it('maps past Z into two letters', () => {
      expect(toA1Column(27)).to.equal('AA');
      expect(toA1Column(28)).to.equal('AB');
      expect(toA1Column(52)).to.equal('AZ');
      expect(toA1Column(53)).to.equal('BA');
    });
  });

  describe('mergeRequiredHeaders', () => {
    it('appends the required columns a sheet is missing', () => {
      const merged = mergeRequiredHeaders(['name', 'type', 'nullable']);
      expect(merged.slice(0, 3)).to.deep.equal(['name', 'type', 'nullable']);
      expect(merged.slice(3)).to.deep.equal([...REQUIRED_PROPERTY_COLUMNS]);
    });

    it('never moves or drops a column the sheet already has', () => {
      const existing = ['description', 'name', 'type', 'master', 'values'];
      const merged = mergeRequiredHeaders(existing);
      expect(merged.slice(0, existing.length)).to.deep.equal(existing);
    });

    // A sheet may carry a column whose YAML key another column also states
    // (`relationship` beside `rel.type`, say). The merge MUST NOT append a twin
    // on top: that duplicates one key across two columns and pushes the grid
    // past Z for nothing. `master` and `relationship` below are retired names a
    // live sheet still has when the push starts.
    it('appends nothing but the required columns', () => {
      const aliasSheet = [
        'name', 'type', 'primaryKey', 'nullable', 'index', 'indexUsing',
        'maxLength/length', 'decimals', 'defaultValue', 'master', 'relationship',
        'subtype', 'values', 'autoIncrement', 'isI18n', 'example', 'description',
      ];
      const merged = mergeRequiredHeaders(aliasSheet);
      const appended = merged.slice(aliasSheet.length);
      // Only the required columns this sheet lacks: it already has values/subtype.
      expect(appended).to.deep.equal(
        REQUIRED_PROPERTY_COLUMNS.filter((c) => !aliasSheet.includes(c)),
      );
      expect(merged).to.not.include('rel.type');
      expect(merged).to.not.include('arrayOptions.type');
    });

    it('returns the same list when nothing is missing', () => {
      const full = [...PROPERTY_HEADERS];
      expect(mergeRequiredHeaders(full)).to.deep.equal(full);
    });

    // Presence is EXACT-match on purpose. Everything downstream looks a header up
    // by its literal string — `propRow[header]` on push, `HEADER_TO_PROPERTY_FIELD[header]`
    // on pull — so a near-miss like ' Readonly ' is a column nothing can read.
    // Counting it as present would leave the key invisible, which is the very bug
    // this change exists to fix; adding the canonical column beside it does not.
    it('adds the canonical column beside a near-miss header', () => {
      const merged = mergeRequiredHeaders([
        'name', 'type', ' Readonly ', 'UNSIGNED',
      ]);
      expect(merged).to.include('readonly');
      expect(merged).to.include('unsigned');
      expect(merged).to.have.length(4 + REQUIRED_PROPERTY_COLUMNS.length);
    });

    it('adds no duplicates', () => {
      const merged = mergeRequiredHeaders(['name', 'name', 'type']);
      expect(merged.filter((h: string) => h === 'readonly')).to.have.length(1);
    });

    it('keeps every required column inside PROPERTY_HEADERS', () => {
      for (const column of REQUIRED_PROPERTY_COLUMNS) {
        expect(PROPERTY_HEADERS, `"${column}" is not a sheet column`).to.include(column);
      }
    });
  });

  describe('sheetControlledHeaders', () => {
    const headers = ['name', 'type', 'description', 'readonly', 'unsigned'];

    it('keeps a required column that carries a value somewhere', () => {
      const rows = [
        ['code', 'varchar', 'the code', '\u2713', ''],
        ['name', 'varchar', 'the name', '', ''],
      ];
      // `readonly` is ticked on one row and stays; `unsigned` is empty on both.
      expect(sheetControlledHeaders(headers, rows)).to.deep.equal([
        'name',
        'type',
        'description',
        'readonly',
      ]);
    });

    // A column added to row 1 by hand, before any push has filled it, is not the
    // user clearing 67 `indexName` declarations — it is an empty column. Treating
    // it as sheet-controlled would delete every one of those keys on the next pull.
    it('drops a required column that is empty everywhere', () => {
      const rows = [
        ['code', 'varchar', 'the code', '', ''],
        ['name', 'varchar', 'the name', '', ''],
      ];
      expect(sheetControlledHeaders(headers, rows)).to.deep.equal([
        'name',
        'type',
        'description',
      ]);
    });

    it('leaves the older columns alone, empty or not', () => {
      const rows = [['code', 'varchar', '', '\u2713', '']];
      const kept = sheetControlledHeaders(['name', 'type', 'description', 'readonly'], rows);
      expect(kept).to.include('description');
    });

    it('scans past the first row', () => {
      const rows = [
        ['code', 'varchar', '', '', ''],
        ['total', 'int', '', '', '\u2713'],
      ];
      expect(sheetControlledHeaders(headers, rows)).to.include('unsigned');
      expect(sheetControlledHeaders(headers, rows)).to.not.include('readonly');
    });

    it('handles rows shorter than the header list', () => {
      const rows = [['code', 'varchar']];
      expect(sheetControlledHeaders(headers, rows)).to.deep.equal([
        'name',
        'type',
        'description',
      ]);
    });
  });

  describe('REMOVED_PROPERTY_COLUMNS', () => {
    it('is gone from the canonical column list', () => {
      for (const column of REMOVED_PROPERTY_COLUMNS) {
        expect(PROPERTY_HEADERS, `"${column}" is still a column`).to.not.include(column);
      }
    });

    it('keeps the column that carries each retired key', () => {
      // Each retired column duplicated a key another column already carries, or
      // holds a key the YAML owns alone. Nothing here may take an alias with it.
      for (const alias of ['values', 'subtype', 'relationship', 'maxLength/length']) {
        expect(REMOVED_PROPERTY_COLUMNS).to.not.include(alias);
      }
    });
  });

  describe('retiredHeaderIndexes', () => {
    it('finds the retired columns in a sheet', () => {
      const headers = ['name', 'type', 'primaryKey', 'nullable', 'decimals', 'values'];
      expect(retiredHeaderIndexes(headers)).to.deep.equal([4, 2]);
    });

    // Descending, because deleting column 2 shifts everything to its right: an
    // ascending sweep would delete the wrong columns after the first one.
    it('returns the indexes highest first', () => {
      const headers = ['primaryKey', 'name', 'decimals', 'type', 'enumOptions'];
      expect(retiredHeaderIndexes(headers)).to.deep.equal([4, 2, 0]);
    });

    it('returns nothing for a sheet already pruned', () => {
      expect(retiredHeaderIndexes(['name', 'type', 'values'])).to.deep.equal([]);
    });

    it('matches the column name exactly', () => {
      expect(retiredHeaderIndexes(['name', ' primaryKey', 'PRIMARYKEY'])).to.deep.equal([]);
    });
  });

  describe('RENAMED_PROPERTY_COLUMNS', () => {
    it('renames the length, relation-type and widget columns', () => {
      expect(RENAMED_PROPERTY_COLUMNS).to.deep.equal({
        'maxLength/length': 'length',
        relationship: 'rel.type',
        webComponent: 'widget.type',
      });
    });

    it('guarantees the widget column, its only carrier', () => {
      expect(REQUIRED_PROPERTY_COLUMNS).to.include('widget.type');
    });

    it('uses the new name in the canonical list, never the old one', () => {
      for (const [from, to] of Object.entries(RENAMED_PROPERTY_COLUMNS)) {
        expect(PROPERTY_HEADERS, `"${from}" is still a column`).to.not.include(from);
        expect(PROPERTY_HEADERS, `"${to}" is missing`).to.include(to);
      }
    });
  });

  describe('renamedHeaders', () => {
    it('reports each old header with its index and new name', () => {
      expect(
        renamedHeaders(['name', 'type', 'maxLength/length', 'values']),
      ).to.deep.equal([
        { column: 2, from: 'maxLength/length', takenBy: -1, to: 'length' },
      ]);
    });

    // `rel.type` already exists on a live sheet, holding the long form. The
    // renamed column claims the name, so the sitting tenant has to go first or
    // the sheet ends up with two columns called `rel.type`.
    it('reports the column that already holds the target name', () => {
      expect(
        renamedHeaders(['name', 'rel.type', 'relationship', 'description']),
      ).to.deep.equal([
        { column: 2, from: 'relationship', takenBy: 1, to: 'rel.type' },
      ]);
    });

    it('reports nothing for a sheet already renamed', () => {
      expect(renamedHeaders(['name', 'type', 'length'])).to.deep.equal([]);
    });

    it('matches the header name exactly', () => {
      expect(renamedHeaders(['name', ' maxLength/length'])).to.deep.equal([]);
    });
  });
});
