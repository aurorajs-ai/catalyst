import {
  isCustomFieldValueMissing,
  isOptionMember,
} from './validate-custom-field-capture-value';

describe('isCustomFieldValueMissing', () => {
  it('treats null and undefined as missing', () => {
    expect(isCustomFieldValueMissing(null)).toBe(true);
    expect(isCustomFieldValueMissing(undefined as unknown as null)).toBe(true);
  });

  it('treats an empty or whitespace-only string as missing', () => {
    expect(isCustomFieldValueMissing('')).toBe(true);
    expect(isCustomFieldValueMissing('   ')).toBe(true);
  });

  it('treats a non-empty string as present', () => {
    expect(isCustomFieldValueMissing('Email')).toBe(false);
  });

  it('treats an empty array as missing and a non-empty array as present', () => {
    expect(isCustomFieldValueMissing([])).toBe(true);
    expect(isCustomFieldValueMissing(['opt-1'])).toBe(false);
  });

  it('treats false and 0 as present — a real answer, not an absence of one', () => {
    expect(isCustomFieldValueMissing(false)).toBe(false);
    expect(isCustomFieldValueMissing(0)).toBe(false);
  });
});

describe('isOptionMember', () => {
  const allowed = new Set(['opt-1', 'opt-2']);

  it('is true for null/undefined — absence is a required/missing concern, not membership', () => {
    expect(isOptionMember(null, allowed)).toBe(true);
    expect(isOptionMember(undefined as unknown as null, allowed)).toBe(true);
  });

  it('validates a single select value against the catalog', () => {
    expect(isOptionMember('opt-1', allowed)).toBe(true);
    expect(isOptionMember('opt-9', allowed)).toBe(false);
  });

  it('validates every id of a multiselect value against the catalog', () => {
    expect(isOptionMember(['opt-1', 'opt-2'], allowed)).toBe(true);
    expect(isOptionMember(['opt-1', 'opt-9'], allowed)).toBe(false);
    expect(isOptionMember([], allowed)).toBe(true);
  });
});
