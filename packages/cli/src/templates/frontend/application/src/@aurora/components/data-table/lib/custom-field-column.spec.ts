import { pickCustomFieldValue, type CustomFieldValueRow } from './custom-field-column';

/**
 * `pickCustomFieldValue` — accessor half of cell rendering (design.md D4). An ENCRYPTED
 * definition has no typed column to read: the API never returns the stored value (masked on
 * every format pass), so there is nothing for a row to carry and nothing for this function to
 * pick.
 */
describe('pickCustomFieldValue — encrypted (add-encrypted-custom-field-type, design.md D4)', () => {
  it('returns undefined for an encrypted definition even when the row carries OTHER typed columns', () => {
    // A row with only `definitionId` set would pass even if the switch read the wrong column
    // (every other column is `undefined` too). Populating the sibling columns makes this
    // assertion fail if `pickCustomFieldValue` ever reads one of them for 'encrypted'.
    const row: CustomFieldValueRow = {
      definitionId: 'def-1',
      valueText: 'leftover',
      valueNumber: 42,
      valueDate: '2026-01-01',
      valueBoolean: true,
      valueOptionId: 'opt-1',
      valueOptionIds: ['opt-1', 'opt-2'],
    };
    expect(pickCustomFieldValue(row, 'encrypted')).toBeUndefined();
  });

  it('returns undefined for an encrypted definition even when no row matched at all', () => {
    expect(pickCustomFieldValue(undefined, 'encrypted')).toBeUndefined();
  });
});
