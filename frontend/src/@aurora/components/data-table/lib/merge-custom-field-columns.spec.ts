import { FlexRenderComponentInstance, type FlexRenderComponent } from '@tanstack/angular-table';
import { BooleanCell } from '../cells/boolean-cell.component';
import type { DataTableColumnDef } from '../types';
import {
  mergeCustomFieldColumns,
  type CustomFieldDefinitionInput,
} from './merge-custom-field-columns';

/** Minimal CellContext mock — enough for a cell function reading `info.getValue()`. */
const makeInfo = (value: unknown) => ({ getValue: <T = unknown>() => value as T });

interface FakeEntity {
  id: string;
  name: string;
}

const staticColumns: DataTableColumnDef<FakeEntity>[] = [
  {
    accessorKey: 'name',
    id: 'name',
    label: 'Name',
    sortable: true,
    filterable: true,
    filter: { type: 'text' },
    searchable: true,
  },
];

function definition(overrides: Partial<CustomFieldDefinitionInput>): CustomFieldDefinitionInput {
  return {
    definitionId: 'def-1',
    groupId: 'group-1',
    key: 'preferredContact',
    type: 'text',
    label: 'Preferred Contact',
    searchable: true,
    filterable: true,
    ...overrides,
  };
}

describe('mergeCustomFieldColumns', () => {
  it('keeps every static column untouched (regression)', () => {
    const merged = mergeCustomFieldColumns(staticColumns, [], []);
    expect(merged).toEqual(staticColumns);
  });

  it('appends a synthetic column for a definition whose group is associated to the entity', () => {
    const merged = mergeCustomFieldColumns(staticColumns, [definition({})], ['group-1']);

    expect(merged).toHaveLength(2);
    const synthetic = merged[1];
    expect(synthetic.id).toBe('customField.def-1');
    expect(synthetic.customField).toEqual({ definitionId: 'def-1', type: 'text' });
  });

  it('omits a definition whose group is NOT associated to the queried entity — never reaches where', () => {
    const merged = mergeCustomFieldColumns(
      staticColumns,
      [definition({ definitionId: 'def-orphan', groupId: 'group-not-associated' })],
      ['group-1'],
    );

    expect(merged).toEqual(staticColumns);
    expect(merged.some((col) => col.id === 'customField.def-orphan')).toBe(false);
  });

  it('accepts the associated-group scope as a Set as well as an array', () => {
    const merged = mergeCustomFieldColumns(staticColumns, [definition({})], new Set(['group-1']));
    expect(merged).toHaveLength(2);
  });

  it('marks every synthetic column sortable: false, never true (v1 has no order support)', () => {
    const merged = mergeCustomFieldColumns(
      staticColumns,
      [
        definition({ definitionId: 'def-1' }),
        definition({ definitionId: 'def-2', type: 'select' }),
      ],
      ['group-1'],
    );

    const synthetics = merged.filter((col) => col.customField);
    expect(synthetics).toHaveLength(2);
    for (const col of synthetics) {
      expect(col.sortable).toBe(false);
    }
  });

  it('carries filterable through from the definition', () => {
    const merged = mergeCustomFieldColumns(
      staticColumns,
      [definition({ filterable: false })],
      ['group-1'],
    );
    expect(merged[1].filterable).toBe(false);
  });

  it('declares a free-text filter on a filterable synthetic column and none otherwise', () => {
    const merged = mergeCustomFieldColumns(
      staticColumns,
      [
        definition({ definitionId: 'on', filterable: true }),
        definition({ definitionId: 'off', filterable: false }),
      ],
      ['group-1'],
    );
    const on = merged.find((col) => col.customField?.definitionId === 'on');
    const off = merged.find((col) => col.customField?.definitionId === 'off');
    expect(on?.filter).toEqual({ type: 'text' });
    expect(off?.filter).toBeUndefined();
  });

  it('marks text/select/multiselect definitions searchable when the definition opts in', () => {
    const merged = mergeCustomFieldColumns(
      staticColumns,
      [
        definition({ definitionId: 'd-text', type: 'text', searchable: true }),
        definition({ definitionId: 'd-select', type: 'select', searchable: true }),
        definition({ definitionId: 'd-multi', type: 'multiselect', searchable: true }),
      ],
      ['group-1'],
    );

    const byId = Object.fromEntries(merged.map((col) => [col.id, col]));
    expect(byId['customField.d-text'].searchable).toBe(true);
    expect(byId['customField.d-select'].searchable).toBe(true);
    expect(byId['customField.d-multi'].searchable).toBe(true);
  });

  // No synthetic column at all for an ENCRYPTED definition — the API never returns the value,
  // so a column would always render an empty cell. mergeCustomFieldColumns filters it out
  // before mapping, regardless of its searchable/filterable flags.
  it('produces NO synthetic column for an encrypted definition, even with searchable/filterable true', () => {
    const merged = mergeCustomFieldColumns(
      staticColumns,
      [
        definition({
          definitionId: 'd-enc',
          type: 'encrypted',
          searchable: true,
          filterable: true,
        }),
      ],
      ['group-1'],
    );

    expect(merged).toEqual(staticColumns);
    expect(merged.some((col) => col.id === 'customField.d-enc')).toBe(false);
  });

  it('forces searchable: false for number/date/boolean even when the definition marks searchable: true (type mismatch guard)', () => {
    const merged = mergeCustomFieldColumns(
      staticColumns,
      [
        definition({ definitionId: 'd-number', type: 'number', searchable: true }),
        definition({ definitionId: 'd-date', type: 'date', searchable: true }),
        definition({ definitionId: 'd-boolean', type: 'boolean', searchable: true }),
      ],
      ['group-1'],
    );

    const byId = Object.fromEntries(merged.map((col) => [col.id, col]));
    expect(byId['customField.d-number'].searchable).toBe(false);
    expect(byId['customField.d-date'].searchable).toBe(false);
    expect(byId['customField.d-boolean'].searchable).toBe(false);
  });

  describe('customFieldValues eager-load wiring (task 6.11)', () => {
    it('declares the customFieldValues relation on every synthetic column so getRelationsNode picks it up', () => {
      const merged = mergeCustomFieldColumns(staticColumns, [definition({})], ['group-1']);
      expect(merged[1].relation).toEqual({ association: 'customFieldValues' });
    });
  });

  describe('cell rendering (task 6.11)', () => {
    interface FakeRow {
      customFieldValues?: Array<{ definitionId: string; [key: string]: unknown }>;
    }

    interface TestableColumn {
      accessorFn: (r: FakeRow) => unknown;
      cell: (info?: ReturnType<typeof makeInfo>) => unknown;
    }

    function mergedSynthetic(overrides: Partial<CustomFieldDefinitionInput>): TestableColumn {
      const merged = mergeCustomFieldColumns<FakeRow>(
        [],
        [definition(overrides)],
        [overrides.groupId ?? 'group-1'],
      );
      return merged[0] as unknown as TestableColumn;
    }

    it('accessorFn reads valueText for a text definition matched by definitionId', () => {
      const col = mergedSynthetic({ definitionId: 'def-1', type: 'text' });
      const row: FakeRow = { customFieldValues: [{ definitionId: 'def-1', valueText: 'hello' }] };
      expect(col.accessorFn(row)).toBe('hello');
      expect(col.cell(makeInfo('hello'))).toBe('hello');
    });

    it('accessorFn returns undefined and cell renders empty string when no value row matches', () => {
      const col = mergedSynthetic({ definitionId: 'def-1', type: 'text' });
      const row: FakeRow = { customFieldValues: [] };
      expect(col.accessorFn(row)).toBeUndefined();
      expect(col.cell(makeInfo(undefined))).toBe('');
    });

    it('renders valueNumber as a string', () => {
      const col = mergedSynthetic({ definitionId: 'def-2', type: 'number' });
      const row: FakeRow = { customFieldValues: [{ definitionId: 'def-2', valueNumber: 33.33 }] };
      expect(col.accessorFn(row)).toBe(33.33);
      expect(col.cell(makeInfo(33.33))).toBe('33.33');
    });

    it('renders empty string for a non-number valueNumber (defensive — never NaN-string)', () => {
      const col = mergedSynthetic({ definitionId: 'def-2', type: 'number' });
      expect(col.cell(makeInfo('not-a-number'))).toBe('');
    });

    it('renders valueOptionId resolved to its label via resolveOptionLabel for a select definition', () => {
      const col = mergedSynthetic({
        definitionId: 'def-3',
        type: 'select',
        resolveOptionLabel: (id) => (id === 'opt-1' ? 'Email' : id),
      });
      const row: FakeRow = {
        customFieldValues: [{ definitionId: 'def-3', valueOptionId: 'opt-1' }],
      };
      expect(col.accessorFn(row)).toBe('opt-1');
      expect(col.cell(makeInfo('opt-1'))).toBe('Email');
    });

    it('falls back to the raw optionId when resolveOptionLabel is absent', () => {
      const col = mergedSynthetic({ definitionId: 'def-3', type: 'select' });
      expect(col.cell(makeInfo('opt-1'))).toBe('opt-1');
    });

    it('renders valueOptionIds joined by comma with each id resolved to its label for a multiselect definition', () => {
      const col = mergedSynthetic({
        definitionId: 'def-4',
        type: 'multiselect',
        resolveOptionLabel: (id) => ({ 'opt-1': 'Email', 'opt-2': 'Phone' })[id] ?? id,
      });
      const row: FakeRow = {
        customFieldValues: [{ definitionId: 'def-4', valueOptionIds: ['opt-1', 'opt-2'] }],
      };
      expect(col.accessorFn(row)).toEqual(['opt-1', 'opt-2']);
      expect(col.cell(makeInfo(['opt-1', 'opt-2']))).toBe('Email, Phone');
    });

    it('renders a boolean definition via the shared BooleanCell component, not raw text', () => {
      const col = mergedSynthetic({ definitionId: 'def-5', type: 'boolean' });
      const rendered = col.cell();
      expect(rendered).toBeInstanceOf(FlexRenderComponentInstance);
      expect((rendered as FlexRenderComponent).component).toBe(BooleanCell);
    });
  });
});
