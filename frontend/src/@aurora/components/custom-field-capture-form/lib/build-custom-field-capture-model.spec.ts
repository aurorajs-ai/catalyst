import { buildCustomFieldCaptureModel } from './build-custom-field-capture-model';
import type {
  CustomFieldCaptureDefinition,
  CustomFieldValueRow,
} from './custom-field-capture-form.types';

function definition(
  overrides: Partial<CustomFieldCaptureDefinition>,
): CustomFieldCaptureDefinition {
  return {
    definitionId: 'def-1',
    rowId: 1,
    type: 'text',
    label: 'Preferred contact',
    required: false,
    ...overrides,
  };
}

describe('buildCustomFieldCaptureModel', () => {
  it('defaults every type to its empty value when no row matches', () => {
    const definitions: CustomFieldCaptureDefinition[] = [
      definition({ definitionId: 'text-1', type: 'text' }),
      definition({ definitionId: 'number-1', type: 'number' }),
      definition({ definitionId: 'date-1', type: 'date' }),
      definition({ definitionId: 'boolean-1', type: 'boolean' }),
      definition({ definitionId: 'select-1', type: 'select' }),
      definition({ definitionId: 'multiselect-1', type: 'multiselect' }),
    ];

    const model = buildCustomFieldCaptureModel(definitions, []);

    expect(model).toEqual({
      'text-1': '',
      'number-1': null,
      'date-1': null,
      'boolean-1': false,
      'select-1': null,
      'multiselect-1': [],
    });
  });

  it('picks the typed value from a matching row per definition type', () => {
    const definitions: CustomFieldCaptureDefinition[] = [
      definition({ definitionId: 'text-1', type: 'text' }),
      definition({ definitionId: 'number-1', type: 'number' }),
      definition({ definitionId: 'date-1', type: 'date' }),
      definition({ definitionId: 'boolean-1', type: 'boolean' }),
      definition({ definitionId: 'select-1', type: 'select' }),
      definition({ definitionId: 'multiselect-1', type: 'multiselect' }),
    ];
    const rows: CustomFieldValueRow[] = [
      { definitionId: 'text-1', valueText: 'Email' },
      { definitionId: 'number-1', valueNumber: 42.5 },
      { definitionId: 'date-1', valueDate: '2026-01-15' },
      { definitionId: 'boolean-1', valueBoolean: true },
      { definitionId: 'select-1', valueOptionId: 'opt-1' },
      { definitionId: 'multiselect-1', valueOptionIds: ['opt-1', 'opt-2'] },
    ];

    const model = buildCustomFieldCaptureModel(definitions, rows);

    expect(model).toEqual({
      'text-1': 'Email',
      'number-1': 42.5,
      'date-1': '2026-01-15',
      'boolean-1': true,
      'select-1': 'opt-1',
      'multiselect-1': ['opt-1', 'opt-2'],
    });
  });

  it('seeds a real JS number when the wire delivers valueNumber as a numeric STRING (T-163 fix 2 — GraphQLFloat passthrough over a Postgres numeric column)', () => {
    const definitions: CustomFieldCaptureDefinition[] = [
      definition({ definitionId: 'number-1', type: 'number' }),
    ];
    const rows: CustomFieldValueRow[] = [{ definitionId: 'number-1', valueNumber: '33.33' }];

    const model = buildCustomFieldCaptureModel(definitions, rows);

    expect(model['number-1']).toBe(33.33);
    expect(typeof model['number-1']).toBe('number');
  });

  it('falls back to the empty default when the matching row has no value for that column', () => {
    const definitions: CustomFieldCaptureDefinition[] = [
      definition({ definitionId: 'text-1', type: 'text' }),
    ];
    const rows: CustomFieldValueRow[] = [{ definitionId: 'text-1', valueText: null }];

    const model = buildCustomFieldCaptureModel(definitions, rows);

    expect(model['text-1']).toBe('');
  });

  // add-encrypted-custom-field-type, design.md D5: the input always starts empty — the API
  // never returns the stored value, so there is nothing to seed it with, whether or not a row
  // exists for the definition.
  it('seeds an encrypted definition with the empty string when no row matches', () => {
    const definitions: CustomFieldCaptureDefinition[] = [
      definition({ definitionId: 'enc-1', type: 'encrypted' }),
    ];

    const model = buildCustomFieldCaptureModel(definitions, []);

    expect(model['enc-1']).toBe('');
  });

  it('seeds an encrypted definition with the empty string even when a persisted row exists for it', () => {
    const definitions: CustomFieldCaptureDefinition[] = [
      definition({ definitionId: 'enc-1', type: 'encrypted' }),
    ];
    // Every other typed column populated: a row with only `definitionId` set would pass even if
    // the seed accidentally read one of these (all `undefined` too). This fails if it ever does.
    const rows: CustomFieldValueRow[] = [
      {
        definitionId: 'enc-1',
        valueText: 'leftover',
        valueNumber: 42,
        valueDate: '2026-01-01',
        valueBoolean: true,
        valueOptionId: 'opt-1',
        valueOptionIds: ['opt-1', 'opt-2'],
      },
    ];

    const model = buildCustomFieldCaptureModel(definitions, rows);

    expect(model['enc-1']).toBe('');
  });
});
