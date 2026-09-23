import { pickCustomFieldValue, type CustomFieldValueRow } from './custom-field-column';

/**
 * `pickCustomFieldValue` — accessor half of cell rendering (design.md D4). An ENCRYPTED
 * definition has no typed column to read: the API never returns the stored value (masked on
 * every format pass), so there is nothing for a row to carry and nothing for this function to
 * pick.
 */
describe('pickCustomFieldValue — encrypted (add-encrypted-custom-field-type, design.md D4)', () => {
  it('returns undefined for an encrypted definition, regardless of the row shape', () => {
    const row: CustomFieldValueRow = { definitionId: 'def-1' };
    expect(pickCustomFieldValue(row, 'encrypted')).toBeUndefined();
  });

  it('returns undefined for an encrypted definition even when no row matched at all', () => {
    expect(pickCustomFieldValue(undefined, 'encrypted')).toBeUndefined();
  });
});
