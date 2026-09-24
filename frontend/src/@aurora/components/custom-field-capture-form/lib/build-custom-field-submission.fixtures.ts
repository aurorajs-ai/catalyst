import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureValue,
  CustomFieldValueRow,
  CustomFieldValueSubmission,
} from './custom-field-capture-form.types';

/**
 * The case table `buildCustomFieldSubmission()` (design.md D3) is proven
 * against.
 *
 * Each row derives the SEED from `definitions`/`rows` the same way
 * `buildCustomFieldCaptureModel` does, then applies `overrides` on top to get
 * the edited value.
 */
export interface CustomFieldSubmissionCase {
  readonly name: string;
  readonly definitions: ReadonlyArray<CustomFieldCaptureDefinition>;
  readonly rows: ReadonlyArray<CustomFieldValueRow>;
  readonly overrides: Readonly<Record<string, CustomFieldCaptureValue>>;
  readonly expected: ReadonlyArray<CustomFieldValueSubmission>;
}

export const CUSTOM_FIELD_SUBMISSION_CASES: ReadonlyArray<CustomFieldSubmissionCase> = [
  {
    name: 'no changes (no required definition)',
    definitions: [
      { definitionId: 'text-1', rowId: 1, type: 'text', label: 'Nickname', required: false },
      { definitionId: 'bool-1', rowId: 1, type: 'boolean', label: 'Newsletter', required: false },
    ],
    rows: [
      { definitionId: 'text-1', valueText: 'Alice' },
      { definitionId: 'bool-1', valueBoolean: true },
    ],
    overrides: {},
    expected: [],
  },
  {
    name: 'partial change among several persisted values',
    definitions: [
      { definitionId: 'text-1', rowId: 1, type: 'text', label: 'Nickname', required: false },
      { definitionId: 'text-2', rowId: 1, type: 'text', label: 'City', required: false },
    ],
    rows: [
      { definitionId: 'text-1', valueText: 'Alice' },
      { definitionId: 'text-2', valueText: 'Madrid' },
    ],
    overrides: { 'text-1': 'Carol' },
    expected: [{ definitionId: 'text-1', value: 'Carol' }],
  },
  {
    name: 'a persisted text cleared to an empty string sends null',
    definitions: [
      { definitionId: 'text-1', rowId: 1, type: 'text', label: 'Nickname', required: false },
    ],
    rows: [{ definitionId: 'text-1', valueText: 'Alice' }],
    overrides: { 'text-1': '' },
    expected: [{ definitionId: 'text-1', value: null }],
  },
  {
    name: 'a persisted text cleared to a whitespace-only string sends null',
    definitions: [
      { definitionId: 'text-1', rowId: 1, type: 'text', label: 'Nickname', required: false },
    ],
    rows: [{ definitionId: 'text-1', valueText: 'Alice' }],
    overrides: { 'text-1': '   ' },
    expected: [{ definitionId: 'text-1', value: null }],
  },
  {
    name: 'a required definition seeded with a persisted value and left untouched is still sent',
    definitions: [
      { definitionId: 'text-1', rowId: 1, type: 'text', label: 'Nickname', required: true },
    ],
    rows: [{ definitionId: 'text-1', valueText: 'Alice' }],
    overrides: {},
    expected: [{ definitionId: 'text-1', value: 'Alice' }],
  },
  {
    name: 'a required boolean left at false on create is sent',
    definitions: [
      { definitionId: 'bool-1', rowId: 1, type: 'boolean', label: 'Consent', required: true },
    ],
    rows: [],
    overrides: {},
    expected: [{ definitionId: 'bool-1', value: false }],
  },
  {
    name: 'an untouched optional boolean on create is not sent',
    definitions: [
      { definitionId: 'bool-1', rowId: 1, type: 'boolean', label: 'Newsletter', required: false },
    ],
    rows: [],
    overrides: {},
    expected: [],
  },
  {
    name: 'an encrypted input left empty on edit is not sent — the stored value is kept',
    definitions: [
      { definitionId: 'enc-1', rowId: 1, type: 'encrypted', label: 'API token', required: false },
    ],
    rows: [{ definitionId: 'enc-1' }],
    overrides: {},
    expected: [],
  },
  {
    name: 'an optional encrypted input typed as whitespace-only on edit is not sent — a blank never deletes the stored value',
    definitions: [
      { definitionId: 'enc-1', rowId: 1, type: 'encrypted', label: 'API token', required: false },
    ],
    rows: [{ definitionId: 'enc-1' }],
    overrides: { 'enc-1': '   ' },
    expected: [],
  },
  {
    name: 'a required encrypted input typed as whitespace-only on edit is not sent — a blank never deletes the stored value',
    definitions: [
      { definitionId: 'enc-1', rowId: 1, type: 'encrypted', label: 'API token', required: true },
    ],
    rows: [{ definitionId: 'enc-1' }],
    overrides: { 'enc-1': '   ' },
    expected: [],
  },
  {
    name: 'a typed encrypted value is sent as the plaintext',
    definitions: [
      { definitionId: 'enc-1', rowId: 1, type: 'encrypted', label: 'API token', required: false },
    ],
    rows: [],
    overrides: { 'enc-1': 's3cr3t-Pa55' },
    expected: [{ definitionId: 'enc-1', value: 's3cr3t-Pa55' }],
  },
  {
    name: 'with a persisted row already on the entity, typing a new encrypted value on edit sends it',
    definitions: [
      { definitionId: 'enc-1', rowId: 1, type: 'encrypted', label: 'API token', required: false },
    ],
    rows: [{ definitionId: 'enc-1' }],
    overrides: { 'enc-1': 'r0tated-Secret' },
    expected: [{ definitionId: 'enc-1', value: 'r0tated-Secret' }],
  },
  {
    name: 'a required encrypted left empty is missing, not sent (unlike a required boolean false)',
    definitions: [
      { definitionId: 'enc-1', rowId: 1, type: 'encrypted', label: 'API token', required: true },
    ],
    rows: [],
    overrides: {},
    expected: [],
  },
];
