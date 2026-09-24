import '@angular/compiler';
import { signal, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { applyEach, form } from '@angular/forms/signals';
import { customFieldCaptureEntrySchema } from './custom-field-capture-entry-schema';
import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureValue,
} from './custom-field-capture-form.types';

interface HostModel {
  customFieldValues: Record<string, CustomFieldCaptureValue>;
}

/** Mounts a real Signal Forms `form()` with `applyEach` wired to the entry
 * schema under test — `form()` calls `inject()` internally, so it must run
 * inside an injection context (mirrors password-input.component.spec.ts).
 * `persistedDefinitionIds` defaults to an empty set — every existing test
 * in this file exercises the ordinary (non-ENCRYPTED) required rule, which
 * that empty set leaves unaffected (design.md D6). */
function mountForm(
  definitionsById: WritableSignal<ReadonlyMap<string, CustomFieldCaptureDefinition>>,
  initial: Record<string, CustomFieldCaptureValue>,
  persistedDefinitionIds: WritableSignal<ReadonlySet<string>> = signal(new Set()),
) {
  const model = signal<HostModel>({ customFieldValues: initial });
  const signalForm = TestBed.runInInjectionContext(() =>
    form(model, (path) => {
      applyEach(
        path.customFieldValues,
        customFieldCaptureEntrySchema(definitionsById, persistedDefinitionIds),
      );
    }),
  );
  return { model, signalForm };
}

// `rowId` defaults per call-site index — this suite exercises validation, not ordering, so
// none of its cases care about the actual value, only that the (now mandatory) field exists.
function definitionsMap(
  ...definitions: Array<Omit<CustomFieldCaptureDefinition, 'rowId'> & { rowId?: number }>
): ReadonlyMap<string, CustomFieldCaptureDefinition> {
  return new Map(
    definitions.map((definition, index) => [
      definition.definitionId,
      { rowId: index + 1, ...definition },
    ]),
  );
}

describe('customFieldCaptureEntrySchema', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('reports a required error for a required text left empty or whitespace-only', () => {
    const definitionsById = signal(
      definitionsMap({ definitionId: 'd1', type: 'text', label: 'Nickname', required: true }),
    );
    const { signalForm } = mountForm(definitionsById, { d1: '   ' });

    expect(
      signalForm.customFieldValues['d1']()
        .errors()
        .some((e) => e.kind === 'required'),
    ).toBe(true);
  });

  it('reports a required error for a required multiselect left at []', () => {
    const definitionsById = signal(
      definitionsMap({
        definitionId: 'd1',
        type: 'multiselect',
        label: 'Tags',
        required: true,
        options: [{ id: 'opt-1', label: 'Urgent' }],
      }),
    );
    const { signalForm } = mountForm(definitionsById, { d1: [] });

    expect(
      signalForm.customFieldValues['d1']()
        .errors()
        .some((e) => e.kind === 'required'),
    ).toBe(true);
  });

  it('treats a required boolean false and a required number 0 as answered — no error', () => {
    const definitionsById = signal(
      definitionsMap(
        { definitionId: 'bool-1', type: 'boolean', label: 'Consent', required: true },
        { definitionId: 'num-1', type: 'number', label: 'Amount', required: true },
      ),
    );
    const { signalForm } = mountForm(definitionsById, { 'bool-1': false, 'num-1': 0 });

    expect(signalForm.customFieldValues['bool-1']().errors()).toEqual([]);
    expect(signalForm.customFieldValues['num-1']().errors()).toEqual([]);
  });

  it('reports a customFieldOption error for a select value outside the option catalog', () => {
    const definitionsById = signal(
      definitionsMap({
        definitionId: 'd1',
        type: 'select',
        label: 'Channel',
        required: false,
        options: [{ id: 'opt-1', label: 'Email' }],
      }),
    );
    const { signalForm } = mountForm(definitionsById, { d1: 'opt-9' });

    expect(
      signalForm.customFieldValues['d1']()
        .errors()
        .some((e) => e.kind === 'customFieldOption'),
    ).toBe(true);
  });

  it('does not error a number beyond the definition scale — the backend rounds it', () => {
    const definitionsById = signal(
      definitionsMap({
        definitionId: 'd1',
        type: 'number',
        label: 'Amount',
        required: false,
        scale: 2,
      }),
    );
    const { signalForm } = mountForm(definitionsById, { d1: 1.239 });

    expect(signalForm.customFieldValues['d1']().errors()).toEqual([]);
  });

  it('follows the definitions signal — a definition turning required changes the errors without rebuilding the form', () => {
    const definitionsById = signal(
      definitionsMap({ definitionId: 'd1', type: 'text', label: 'Nickname', required: false }),
    );
    const { signalForm } = mountForm(definitionsById, { d1: '' });

    expect(signalForm.customFieldValues['d1']().errors()).toEqual([]);

    definitionsById.set(
      definitionsMap({ definitionId: 'd1', type: 'text', label: 'Nickname', required: true }),
    );

    expect(
      signalForm.customFieldValues['d1']()
        .errors()
        .some((e) => e.kind === 'required'),
    ).toBe(true);
  });

  it('applies its rules to a key added to the model late', () => {
    const definitionsById = signal(
      definitionsMap({ definitionId: 'd1', type: 'text', label: 'Nickname', required: true }),
    );
    const { model, signalForm } = mountForm(definitionsById, { d1: 'Alice' });

    definitionsById.set(
      definitionsMap(
        { definitionId: 'd1', type: 'text', label: 'Nickname', required: true },
        { definitionId: 'd2', type: 'text', label: 'Surname', required: true },
      ),
    );
    model.set({ customFieldValues: { d1: 'Alice', d2: '' } });

    expect(
      signalForm.customFieldValues['d2']()
        .errors()
        .some((e) => e.kind === 'required'),
    ).toBe(true);
  });

  it('leaves the host form valid once a required key is removed from the model', () => {
    const definitionsById = signal(
      definitionsMap({ definitionId: 'd1', type: 'text', label: 'Nickname', required: true }),
    );
    const { model, signalForm } = mountForm(definitionsById, { d1: '' });

    expect(signalForm().invalid()).toBe(true);

    definitionsById.set(new Map());
    model.set({ customFieldValues: {} });

    expect(signalForm().invalid()).toBe(false);
  });

  // add-encrypted-custom-field-type, design.md D6: a required ENCRYPTED definition is answered
  // when the entity being edited already has a persisted value row for it (the persisted rows
  // still arrive for ENCRYPTED — only the value column is masked, id/definitionId are not).
  describe('encrypted required rule reads persistedDefinitionIds (design.md D6)', () => {
    it('a required encrypted definition with its id in the persisted set and an empty value has no error', () => {
      const definitionsById = signal(
        definitionsMap({
          definitionId: 'enc-1',
          type: 'encrypted',
          label: 'API token',
          required: true,
        }),
      );
      const persistedDefinitionIds = signal<ReadonlySet<string>>(new Set(['enc-1']));
      const { signalForm } = mountForm(definitionsById, { 'enc-1': '' }, persistedDefinitionIds);

      expect(signalForm.customFieldValues['enc-1']().errors()).toEqual([]);
    });

    it('the same definition NOT in the persisted set has the required error', () => {
      const definitionsById = signal(
        definitionsMap({
          definitionId: 'enc-1',
          type: 'encrypted',
          label: 'API token',
          required: true,
        }),
      );
      const persistedDefinitionIds = signal<ReadonlySet<string>>(new Set());
      const { signalForm } = mountForm(definitionsById, { 'enc-1': '' }, persistedDefinitionIds);

      expect(
        signalForm.customFieldValues['enc-1']()
          .errors()
          .some((e) => e.kind === 'required'),
      ).toBe(true);
    });

    it('a typed value clears the required error even when the id is not in the persisted set', () => {
      const definitionsById = signal(
        definitionsMap({
          definitionId: 'enc-1',
          type: 'encrypted',
          label: 'API token',
          required: true,
        }),
      );
      const persistedDefinitionIds = signal<ReadonlySet<string>>(new Set());
      const { signalForm } = mountForm(
        definitionsById,
        { 'enc-1': 's3cr3t' },
        persistedDefinitionIds,
      );

      expect(signalForm.customFieldValues['enc-1']().errors()).toEqual([]);
    });

    it('a required TEXT definition in the persisted set with an empty value still has the error — the persisted-row exception is ENCRYPTED-only', () => {
      const definitionsById = signal(
        definitionsMap({ definitionId: 'txt-1', type: 'text', label: 'Nickname', required: true }),
      );
      const persistedDefinitionIds = signal<ReadonlySet<string>>(new Set(['txt-1']));
      const { signalForm } = mountForm(definitionsById, { 'txt-1': '' }, persistedDefinitionIds);

      expect(
        signalForm.customFieldValues['txt-1']()
          .errors()
          .some((e) => e.kind === 'required'),
      ).toBe(true);
    });

    it('changing the persisted-set signal re-evaluates the rule without rebuilding the form', () => {
      const definitionsById = signal(
        definitionsMap({
          definitionId: 'enc-1',
          type: 'encrypted',
          label: 'API token',
          required: true,
        }),
      );
      const persistedDefinitionIds = signal<ReadonlySet<string>>(new Set());
      const { signalForm } = mountForm(definitionsById, { 'enc-1': '' }, persistedDefinitionIds);

      expect(
        signalForm.customFieldValues['enc-1']()
          .errors()
          .some((e) => e.kind === 'required'),
      ).toBe(true);

      persistedDefinitionIds.set(new Set(['enc-1']));

      expect(signalForm.customFieldValues['enc-1']().errors()).toEqual([]);
    });
  });
});
