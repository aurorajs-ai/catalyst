import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { applyEach, form, validate } from '@angular/forms/signals';
import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureGroup,
  CustomFieldCaptureValue,
} from './custom-field-capture-form.types';
import {
  customFieldFieldClasses,
  customFieldGroupHasErrors,
  customFieldGroupHeaderClasses,
  orderCustomFieldGroups,
} from './custom-field-capture-layout';

function group(overrides: Partial<CustomFieldCaptureGroup> = {}): CustomFieldCaptureGroup {
  return {
    groupId: 'g1',
    rowId: 1,
    label: 'Group',
    definitions: [],
    ...overrides,
  };
}

function definition(
  overrides: Partial<CustomFieldCaptureDefinition> = {},
): CustomFieldCaptureDefinition {
  return {
    definitionId: 'd1',
    rowId: 1,
    type: 'text',
    label: 'Field',
    required: false,
    ...overrides,
  };
}

describe('orderCustomFieldGroups', () => {
  it('orders groups by sort ascending', () => {
    const groups = [
      group({ groupId: 'b', rowId: 2, sort: 20 }),
      group({ groupId: 'a', rowId: 1, sort: 10 }),
    ];

    const ordered = orderCustomFieldGroups(groups);

    expect(ordered.map((g) => g.groupId)).toEqual(['a', 'b']);
  });

  it("orders each group's definitions by sort ascending", () => {
    const groups = [
      group({
        definitions: [
          definition({ definitionId: 'A', rowId: 1, sort: 2 }),
          definition({ definitionId: 'B', rowId: 2, sort: 1 }),
          definition({ definitionId: 'C', rowId: 3, sort: null }),
        ],
      }),
    ];

    const ordered = orderCustomFieldGroups(groups);

    expect(ordered[0]!.definitions.map((d) => d.definitionId)).toEqual(['B', 'A', 'C']);
  });

  it('sorts NULL after every group that has a sort, ties broken by rowId ascending', () => {
    const groups = [
      group({ groupId: 'null-high', rowId: 7, sort: null }),
      group({ groupId: 'null-low', rowId: 3, sort: null }),
      group({ groupId: 'has-sort', rowId: 5, sort: 5 }),
    ];

    const ordered = orderCustomFieldGroups(groups);

    expect(ordered.map((g) => g.groupId)).toEqual(['has-sort', 'null-low', 'null-high']);
  });

  // Given in reverse rowId order: Array.prototype.sort is stable, so without the rowId tie-break
  // the input order would survive and this case would fail.
  it('breaks a tie between equal non-null sorts by rowId ascending', () => {
    const groups = [
      group({
        groupId: 'late',
        rowId: 9,
        sort: 1,
        definitions: [
          definition({ definitionId: 'late', rowId: 8, sort: 3 }),
          definition({ definitionId: 'early', rowId: 4, sort: 3 }),
        ],
      }),
      group({ groupId: 'early', rowId: 2, sort: 1 }),
    ];

    const ordered = orderCustomFieldGroups(groups);

    expect(ordered.map((g) => g.groupId)).toEqual(['early', 'late']);
    expect(ordered[1]!.definitions.map((d) => d.definitionId)).toEqual(['early', 'late']);
  });

  it('does not mutate the input array or its groups', () => {
    const original = [
      group({ groupId: 'b', rowId: 2, sort: 20 }),
      group({ groupId: 'a', rowId: 1, sort: 10 }),
    ];
    const originalOrder = original.map((g) => g.groupId);

    orderCustomFieldGroups(original);

    expect(original.map((g) => g.groupId)).toEqual(originalOrder);
  });
});

describe('customFieldGroupHasErrors', () => {
  interface HostModel {
    customFieldValues: Record<string, CustomFieldCaptureValue>;
  }

  /** `form()` calls `inject()` internally, so it must run inside an injection context
   * (mirrors custom-field-capture-entry-schema.spec.ts's `mountForm`). `invalidIds` drives a
   * forced validator — a stand-in for whatever real rule would flag the field, since this
   * function only reads `invalid()`/`touched()`, not any particular error `kind`. */
  function mountForm(
    initial: Record<string, CustomFieldCaptureValue>,
    invalidIds: ReadonlySet<string> = new Set(),
  ) {
    const model = signal<HostModel>({ customFieldValues: initial });
    return TestBed.runInInjectionContext(() =>
      form(model, (path) => {
        applyEach(path.customFieldValues, (entryPath) => {
          validate(entryPath, (ctx) => (invalidIds.has(ctx.key()) ? { kind: 'forced' } : null));
        });
      }),
    );
  }

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it("is true when a definition's field is invalid and touched", () => {
    const signalForm = mountForm({ d1: '' }, new Set(['d1']));
    signalForm.customFieldValues['d1']!().markAsTouched();

    const result = customFieldGroupHasErrors(
      group({ definitions: [definition({ definitionId: 'd1' })] }),
      signalForm.customFieldValues,
    );

    expect(result).toBe(true);
  });

  it("is false when a definition's field is invalid but untouched", () => {
    const signalForm = mountForm({ d1: '' }, new Set(['d1']));

    const result = customFieldGroupHasErrors(
      group({ definitions: [definition({ definitionId: 'd1' })] }),
      signalForm.customFieldValues,
    );

    expect(result).toBe(false);
  });

  it('is false for a definition with no field in the record', () => {
    const signalForm = mountForm({ d1: '' });

    const result = customFieldGroupHasErrors(
      group({ definitions: [definition({ definitionId: 'ghost' })] }),
      signalForm.customFieldValues,
    );

    expect(result).toBe(false);
  });

  it('is false when no definition is invalid', () => {
    const signalForm = mountForm({ d1: 'Alice' });
    signalForm.customFieldValues['d1']!().markAsTouched();

    const result = customFieldGroupHasErrors(
      group({ definitions: [definition({ definitionId: 'd1' })] }),
      signalForm.customFieldValues,
    );

    expect(result).toBe(false);
  });
});

describe('customFieldFieldClasses', () => {
  it('AC#5 — md:col-span-4 replaces only the md default width of a text field', () => {
    const classes = customFieldFieldClasses(definition({ type: 'text', classes: 'md:col-span-4' }));

    expect(classes).toContain('col-span-12');
    expect(classes).toContain('md:col-span-4');
    expect(classes).not.toContain('md:col-span-12');
  });

  it('adds a non-conflicting class and keeps the default width classes', () => {
    const classes = customFieldFieldClasses(definition({ type: 'text', classes: 'mb-6' }));

    expect(classes).toContain('col-span-12');
    expect(classes).toContain('md:col-span-12');
    expect(classes).toContain('mb-6');
  });

  it('NULL classes return exactly the default classes of the type', () => {
    const withNull = customFieldFieldClasses(definition({ type: 'number', classes: null }));
    const withUndefined = customFieldFieldClasses(definition({ type: 'number' }));

    expect(withNull).toBe('col-span-12 md:col-span-4');
    expect(withUndefined).toBe('col-span-12 md:col-span-4');
  });
});

describe('customFieldGroupHeaderClasses', () => {
  it('replaces only the default text size, keeping the rest of the default header classes', () => {
    const classes = customFieldGroupHeaderClasses(group({ headerClasses: 'text-base' }));

    expect(classes).toContain('text-base');
    expect(classes).not.toContain('text-sm');
    expect(classes).toContain('border-b');
    expect(classes).toContain('pb-2');
    expect(classes).toContain('font-semibold');
  });

  it('NULL headerClasses returns exactly the default header classes', () => {
    const classes = customFieldGroupHeaderClasses(group({ headerClasses: null }));

    expect(classes).toBe('border-b pb-2 text-sm font-semibold');
  });
});
