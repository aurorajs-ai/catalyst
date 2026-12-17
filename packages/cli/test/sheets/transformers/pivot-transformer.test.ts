import { expect } from 'chai';

import type { AuroraPivot } from '../../../src/sheets/domain/types.js';

import { PROPERTY_HEADERS } from '../../../src/sheets/domain/types.js';
import {
  createPivotMetadataRows,
  createPivotSeparator,
  extractPivotNameFromSeparator,
  findAllPivotSections,
  isPivotSeparator,
  parsePivotFromSheetRows,
  parsePivotMetadataRows,
  pivotToSheetRows,
} from '../../../src/sheets/transformers/pivot-transformer.js';

function makePivot(overrides?: Partial<AuroraPivot>): AuroraPivot {
  return {
    aggregateName: 'UserRole',
    aggregateProperties: [
      { name: 'id', primaryKey: true, type: 'id' },
      { name: 'roleId', type: 'id' },
    ],
    boundedContextName: 'iam',
    moduleName: 'userRole',
    moduleNames: 'userRoles',
    ...overrides,
  };
}

describe('pivot-transformer', () => {
  describe('createPivotSeparator', () => {
    it('returns row with Unicode separator and pivot name', () => {
      const row = createPivotSeparator('userRole');
      expect(row[0]).to.include('PIVOT:');
      expect(row[0]).to.include('userRole');
      expect(row[0]).to.include('\u2550');
    });

    it('has correct length matching PROPERTY_HEADERS', () => {
      const row = createPivotSeparator('test');
      expect(row).to.have.length(PROPERTY_HEADERS.length);
    });

    it('has empty strings for non-first cells', () => {
      const row = createPivotSeparator('test');
      for (let i = 1; i < row.length; i++) {
        expect(row[i]).to.equal('');
      }
    });
  });

  describe('isPivotSeparator', () => {
    it('returns true for separator rows', () => {
      const row = createPivotSeparator('userRole');
      expect(isPivotSeparator(row)).to.equal(true);
    });

    it('returns false for normal rows', () => {
      expect(isPivotSeparator(['name', 'type'])).to.equal(false);
      expect(isPivotSeparator(['', ''])).to.equal(false);
    });

    it('returns false for row with only partial match', () => {
      expect(isPivotSeparator(['\u2550\u2550 something'])).to.equal(false);
    });
  });

  describe('extractPivotNameFromSeparator', () => {
    it('extracts name from separator row', () => {
      const row = createPivotSeparator('userRole');
      expect(extractPivotNameFromSeparator(row)).to.equal('userRole');
    });

    it('returns null for non-separator rows', () => {
      expect(extractPivotNameFromSeparator(['name', 'type'])).to.be.null;
    });
  });

  describe('createPivotMetadataRows / parsePivotMetadataRows', () => {
    it('round-trips pivot metadata', () => {
      const pivot = makePivot({
        auditing: { excludedFields: ['x'], isActive: true, maskedFields: [] },
        hasOAuth: false,
        hasTenant: true,
      });
      const rows = createPivotMetadataRows(pivot);
      const parsed = parsePivotMetadataRows(rows);

      expect(parsed.boundedContextName).to.equal('iam');
      expect(parsed.moduleName).to.equal('userRole');
      expect(parsed.moduleNames).to.equal('userRoles');
      expect(parsed.aggregateName).to.equal('UserRole');
      expect(parsed.hasTenant).to.equal(true);
      expect(parsed.auditing?.isActive).to.equal(true);
      expect(parsed.hasOAuth).to.equal(false);
    });

    it('writes the auditing checkbox from auditing.isActive only', () => {
      const cell = (pivot: Partial<AuroraPivot>) =>
        createPivotMetadataRows(makePivot(pivot)).find((row) => row[0] === 'Has Auditing')?.[1];

      expect(cell({ auditing: { excludedFields: [], isActive: true, maskedFields: [] } })).to.equal('\u2713');
      expect(cell({ auditing: { excludedFields: ['x'], isActive: false, maskedFields: [] } })).to.equal('');
      expect(cell({})).to.equal('');
    });

    it('declares no auditing block for an unchecked checkbox', () => {
      const parsed = parsePivotMetadataRows(createPivotMetadataRows(makePivot()));

      expect(parsed.auditing).to.equal(undefined);
    });

    it('creates expected number of metadata rows', () => {
      const rows = createPivotMetadataRows(makePivot());
      expect(rows.length).to.equal(7);
    });
  });

  describe('pivotToSheetRows / parsePivotFromSheetRows', () => {
    it('round-trips pivot data', () => {
      const pivot = makePivot();
      const rows = pivotToSheetRows(pivot);

      expect(rows.length).to.be.greaterThan(0);
      expect(isPivotSeparator(rows[0])).to.equal(true);

      const parsed = parsePivotFromSheetRows(rows);
      expect(parsed).to.not.be.null;
      expect(parsed!.pivotName).to.equal('userRole');
      expect(parsed!.metadata.moduleName).to.equal('userRole');
      expect(parsed!.metadata.aggregateName).to.equal('UserRole');
      expect(parsed!.metadata.boundedContextName).to.equal('iam');
      expect(parsed!.properties.length).to.equal(2);
    });

    it('returns null when no separator found', () => {
      const rows = [['name', 'type'], ['id', 'id']];
      expect(parsePivotFromSheetRows(rows)).to.be.null;
    });

    it('returns null for empty rows', () => {
      expect(parsePivotFromSheetRows([])).to.be.null;
    });
  });

  describe('findAllPivotSections', () => {
    it('finds multiple pivots in a rows array', () => {
      const properRows: string[][] = [
        ['name', 'type'],
        ['id', 'id'],
        createPivotSeparator('userRole'),
        ['', ''],
        createPivotSeparator('userPermission'),
      ];

      const sections = findAllPivotSections(properRows);
      expect(sections).to.have.length(2);
      expect(sections[0].name).to.equal('userRole');
      expect(sections[1].name).to.equal('userPermission');
    });

    it('returns empty array when no pivots', () => {
      const rows = [['name', 'type'], ['id', 'id']];
      expect(findAllPivotSections(rows)).to.have.length(0);
    });

    it('returns correct startIdx', () => {
      const rows: string[][] = [
        ['name', 'type'],
        ['id', 'id'],
        createPivotSeparator('myPivot'),
      ];
      const sections = findAllPivotSections(rows);
      expect(sections[0].startIdx).to.equal(2);
    });
  });
});
