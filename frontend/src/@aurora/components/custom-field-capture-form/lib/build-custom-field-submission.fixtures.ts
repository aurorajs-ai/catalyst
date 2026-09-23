import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureValue,
  CustomFieldValueRow,
  CustomFieldValueSubmission,
} from './custom-field-capture-form.types';

/**
 * The case table task 2.1 (design.md D3) proves against the PRE-MIGRATION
 * component's `submissionValues()`, and task 3.1 proves unchanged against
 * the post-migration `buildCustomFieldSubmission()` — the same table drives
 * both, so the migration cannot silently change the submitted set (AC#4).
 *
 * Both consumers derive the SEED from `definitions`/`rows` the same way the
 * component always did (`buildCustomFieldCaptureModel`), then apply
 * `overrides` on top to get the edited value — so one row exercises both
 * call shapes without drift.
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
      { definitionId: 'text-1', type: 'text', label: 'Nickname', required: false },
      { definitionId: 'bool-1', type: 'boolean', label: 'Newsletter', required: false },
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
      { definitionId: 'text-1', type: 'text', label: 'Nickname', required: false },
      { definitionId: 'text-2', type: 'text', label: 'City', required: false },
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
    definitions: [{ definitionId: 'text-1', type: 'text', label: 'Nickname', required: false }],
    rows: [{ definitionId: 'text-1', valueText: 'Alice' }],
    overrides: { 'text-1': '' },
    expected: [{ definitionId: 'text-1', value: null }],
  },
  {
    name: 'a persisted text cleared to a whitespace-only string sends null',
    definitions: [{ definitionId: 'text-1', type: 'text', label: 'Nickname', required: false }],
    rows: [{ definitionId: 'text-1', valueText: 'Alice' }],
    overrides: { 'text-1': '   ' },
    expected: [{ definitionId: 'text-1', value: null }],
  },
  {
    name: 'a required definition seeded with a persisted value and left untouched is still sent',
    definitions: [{ definitionId: 'text-1', type: 'text', label: 'Nickname', required: true }],
    rows: [{ definitionId: 'text-1', valueText: 'Alice' }],
    overrides: {},
    expected: [{ definitionId: 'text-1', value: 'Alice' }],
  },
  {
    name: 'a required boolean left at false on create is sent',
    definitions: [{ definitionId: 'bool-1', type: 'boolean', label: 'Consent', required: true }],
    rows: [],
    overrides: {},
    expected: [{ definitionId: 'bool-1', value: false }],
  },
  {
    name: 'an untouched optional boolean on create is not sent',
    definitions: [
      { definitionId: 'bool-1', type: 'boolean', label: 'Newsletter', required: false },
    ],
    rows: [],
    overrides: {},
    expected: [],
  },
];
