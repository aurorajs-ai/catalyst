import {
  BusinessPartnerPortalExtractionFieldOriginEnum as ORIGIN,
  BusinessPartnerPortalExtractionFieldScopeEnum as SCOPE,
} from '@api/graphql.js';

import {
  type BusinessPartnerPortalExtractionProfileRow,
  mergeExtractionProfile,
} from './business-partner-portal-extraction-profile.merge.js';

interface RowOptions {
  code?: string;
  scope?: SCOPE;
  origin?: ORIGIN;
  dictionaryContext?: string | null;
  isRequired?: boolean;
  context?: string | null;
  admittedValues?: string[] | null;
}

/** A configuration row for the dictionary field `fieldId`; its code defaults to the id. */
function row(fieldId: string, options: RowOptions = {}): BusinessPartnerPortalExtractionProfileRow {
  return {
    extractionFieldId: fieldId,
    extractionField: {
      scope: options.scope ?? SCOPE.HEADER,
      origin: options.origin ?? ORIGIN.FIXED,
      code: options.code ?? fieldId,
      context: options.dictionaryContext ?? null,
    },
    isRequired: options.isRequired ?? false,
    context: options.context ?? null,
    admittedValues: options.admittedValues ?? null,
  };
}

const none = { globalRows: [], legalEntityRows: [], partnerRows: [] };

describe('mergeExtractionProfile', () => {
  it('lets the supplier row win whole over the legal-entity and global rows', () => {
    const result = mergeExtractionProfile({
      globalRows: [row('f', { isRequired: false, context: 'G', admittedValues: ['X'] })],
      legalEntityRows: [row('f', { isRequired: true, context: 'L' })],
      partnerRows: [row('f', { isRequired: false, context: 'S', admittedValues: null })],
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ isRequired: false, profileContext: 'S', admittedValues: [] });
  });

  it('lets the legal-entity row win over the global row', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [row('f', { isRequired: false, context: 'G', admittedValues: ['X'] })],
      legalEntityRows: [row('f', { isRequired: true, context: 'L', admittedValues: ['Y'] })],
    });

    expect(result[0]).toMatchObject({
      isRequired: true,
      profileContext: 'L',
      admittedValues: ['Y'],
    });
  });

  it('takes a lone global row as it is', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [row('f', { isRequired: true, context: 'G', admittedValues: ['X'] })],
    });

    expect(result[0]).toMatchObject({
      isRequired: true,
      profileContext: 'G',
      admittedValues: ['X'],
    });
  });

  it('does not fall back to a less concrete level when the winning row has an empty context', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [row('f', { context: 'G' })],
      partnerRows: [row('f', { context: null })],
    });

    expect(result[0].profileContext).toBeNull();
  });

  it('does not fall back to a less concrete level when the winning row has empty admitted values', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [row('f', { admittedValues: ['X'] })],
      legalEntityRows: [row('f', { admittedValues: [] })],
    });

    expect(result[0].admittedValues).toEqual([]);
  });

  it('returns the dictionary context and the profile context apart, never concatenated', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [row('f', { dictionaryContext: 'D', context: 'G' })],
      partnerRows: [row('f', { dictionaryContext: 'D', context: 'S' })],
    });

    expect(result[0].dictionaryContext).toBe('D');
    expect(result[0].profileContext).toBe('S');
  });

  it('merges each field independently', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [row('f1', { context: 'G1' }), row('f2', { context: 'G2' })],
      partnerRows: [row('f1', { context: 'S1' })],
    });

    expect(result.map(({ code, profileContext }) => [code, profileContext])).toEqual([
      ['f1', 'S1'],
      ['f2', 'G2'],
    ]);
  });

  it('merges with an absent supplier level', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [row('f', { context: 'G' })],
      legalEntityRows: [row('f', { context: 'L' })],
    });

    expect(result[0].profileContext).toBe('L');
  });

  it('merges with an absent legal-entity level', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [row('f', { context: 'G' })],
      partnerRows: [row('f', { context: 'S' })],
    });

    expect(result[0].profileContext).toBe('S');
  });

  it('returns no entry when no level has a row', () => {
    expect(mergeExtractionProfile(none)).toEqual([]);
  });

  it('returns the identity of the dictionary field next to the row values', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [row('f', { scope: SCOPE.LINE, origin: ORIGIN.CUSTOM })],
    });

    expect(result[0]).toEqual({
      extractionFieldId: 'f',
      scope: SCOPE.LINE,
      origin: ORIGIN.CUSTOM,
      code: 'f',
      dictionaryContext: null,
      profileContext: null,
      isRequired: false,
      admittedValues: [],
    });
  });

  it('orders the entries by scope, then code, then origin, whatever the input order', () => {
    const result = mergeExtractionProfile({
      ...none,
      globalRows: [
        row('line-b', { scope: SCOPE.LINE, code: 'b' }),
        row('line-a', { scope: SCOPE.LINE, code: 'a' }),
        row('header-z', { scope: SCOPE.HEADER, code: 'z' }),
        row('header-m-fixed', { code: 'm', origin: ORIGIN.FIXED }),
        row('header-m-custom', { code: 'm', origin: ORIGIN.CUSTOM }),
      ],
    });

    expect(result.map(({ scope, code, origin }) => `${scope}:${code}:${origin}`)).toEqual([
      'HEADER:m:CUSTOM',
      'HEADER:m:FIXED',
      'HEADER:z:FIXED',
      'LINE:a:FIXED',
      'LINE:b:FIXED',
    ]);
  });

  it('does not mutate its input rows', () => {
    const globalRow = row('f', { admittedValues: ['X'] });
    const snapshot = structuredClone(globalRow);

    mergeExtractionProfile({ ...none, globalRows: [globalRow] });

    expect(globalRow).toEqual(snapshot);
  });
});
