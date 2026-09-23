import '@angular/compiler';
import type { ComponentRef, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { CustomFieldCaptureForm } from './custom-field-capture-form.component';
import { CUSTOM_FIELD_SUBMISSION_CASES } from './lib/build-custom-field-submission.fixtures';
import type {
  CustomFieldCaptureGroup,
  CustomFieldCaptureValue,
  CustomFieldValueRow,
} from './lib/custom-field-capture-form.types';

/** Access protected/internal members via any-cast — standard Angular test pattern (mirrors date-picker.component.spec.ts). */
// biome-ignore lint/suspicious/noExplicitAny: test-only access to internals
function priv(component: CustomFieldCaptureForm): any {
  return component as unknown as Record<string, unknown>;
}

/** Echoes the key so assertions can target `component.valid()`/`submissionValues()` without
 * asserting on rendered i18n text — mirrors validation-message.pipe.spec.ts's mock. */
class TranslocoServiceMock {
  getActiveLang(): string {
    return 'en';
  }
  translate(key: string): string {
    return key;
  }
}

/** Simulates a user edit — `values` only seeds the INITIAL model at construction (linkedSignal),
 * so exercising post-construction validation reruns needs to mutate the live model signal directly. */
function setFieldValue(
  component: CustomFieldCaptureForm,
  definitionId: string,
  value: CustomFieldCaptureValue,
): void {
  const model = priv(component).model as WritableSignal<Record<string, CustomFieldCaptureValue>>;
  model.update((current) => ({ ...current, [definitionId]: value }));
}

describe('CustomFieldCaptureForm', () => {
  let fixture: ComponentFixture<CustomFieldCaptureForm>;
  let component: CustomFieldCaptureForm;
  let componentRef: ComponentRef<CustomFieldCaptureForm>;

  function setGroups(groups: CustomFieldCaptureGroup[], values: CustomFieldValueRow[] = []): void {
    componentRef.setInput('groups', groups);
    componentRef.setInput('values', values);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CustomFieldCaptureForm],
      providers: [{ provide: TranslocoService, useClass: TranslocoServiceMock }],
    });
    fixture = TestBed.createComponent(CustomFieldCaptureForm);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
  });

  it('is valid with no definitions', () => {
    setGroups([]);

    expect(component.valid()).toBe(true);
    expect(component.submissionValues()).toEqual([]);
  });

  it('is valid when an optional text field is left empty, and does NOT emit the untouched empty default (finding #4)', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [{ definitionId: 'd1', type: 'text', label: 'Nickname', required: false }],
      },
    ]);

    expect(component.valid()).toBe(true);
    // An untouched empty default is dropped — it never rewrites a blank row on save.
    expect(component.submissionValues()).toEqual([]);
  });

  it('emits null (not empty string) for a TEXT value CLEARED from a previously-set one, so the backend DELETES the row (T-163 fix 4)', () => {
    setGroups(
      [
        {
          groupId: 'g1',
          label: 'General',
          definitions: [{ definitionId: 'd1', type: 'text', label: 'Nickname', required: false }],
        },
      ],
      [{ definitionId: 'd1', valueText: 'Alice' }],
    );

    // Seed had a value; user clears it → empty but DIFFERENT from the seed → still emitted, as
    // `null` — an empty STRING is a valid TEXT primitive the backend would persist as-is, not
    // delete (spec `custom-field-value-frontend`, "Clearing a value sends null").
    setFieldValue(component, 'd1', '');
    fixture.detectChanges();

    expect(component.submissionValues()).toEqual([{ definitionId: 'd1', value: null }]);
  });

  it('is not dirty right after seeding, and becomes dirty once a value is edited', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [{ definitionId: 'd1', type: 'text', label: 'Nickname', required: false }],
      },
    ]);

    expect(component.dirty()).toBe(false);

    setFieldValue(component, 'd1', 'Alice');
    fixture.detectChanges();

    expect(component.dirty()).toBe(true);
  });

  it('is NOT dirty when a multiselect is re-set to the same ids in a new array reference (fix for finding #10)', () => {
    setGroups(
      [
        {
          groupId: 'g1',
          label: 'General',
          definitions: [
            {
              definitionId: 'd1',
              type: 'multiselect',
              label: 'Tags',
              required: false,
              options: [{ id: 'opt-1', label: 'Urgent' }],
            },
          ],
        },
      ],
      [{ definitionId: 'd1', valueOptionIds: ['opt-1'] }],
    );

    expect(component.dirty()).toBe(false);

    // A new array reference with the SAME content — a per-key `JSON.stringify` comparison would
    // also report false here, but a naive `===` per-key comparison would wrongly report `true`.
    setFieldValue(component, 'd1', ['opt-1']);
    fixture.detectChanges();

    expect(component.dirty()).toBe(false);
  });

  it('is invalid when a required text field is left empty', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [{ definitionId: 'd1', type: 'text', label: 'Nickname', required: true }],
      },
    ]);

    expect(component.valid()).toBe(false);
  });

  it('becomes valid once a required text field is filled in', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [{ definitionId: 'd1', type: 'text', label: 'Nickname', required: true }],
      },
    ]);

    setFieldValue(component, 'd1', 'Alice');
    fixture.detectChanges();

    expect(component.valid()).toBe(true);
    expect(component.submissionValues()).toEqual([{ definitionId: 'd1', value: 'Alice' }]);
  });

  it('treats a required boolean left at false as answered, not missing', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [{ definitionId: 'd1', type: 'boolean', label: 'Consent', required: true }],
      },
    ]);

    expect(component.valid()).toBe(true);
    expect(component.submissionValues()).toEqual([{ definitionId: 'd1', value: false }]);
  });

  it('is invalid when a required multiselect field is left empty', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [
          {
            definitionId: 'd1',
            type: 'multiselect',
            label: 'Tags',
            required: true,
            options: [{ id: 'opt-1', label: 'Urgent' }],
          },
        ],
      },
    ]);

    expect(component.valid()).toBe(false);
  });

  it('remains valid when a number value exceeds the definition scale (fix for finding #6 — the backend rounds, it never rejects)', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [
          { definitionId: 'd1', type: 'number', label: 'Amount', required: false, scale: 2 },
        ],
      },
    ]);

    setFieldValue(component, 'd1', 1.239);
    fixture.detectChanges();

    expect(component.valid()).toBe(true);
    expect(component.submissionValues()).toEqual([{ definitionId: 'd1', value: 1.239 }]);
  });

  it('is valid when a number value is within the definition scale', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [
          { definitionId: 'd1', type: 'number', label: 'Amount', required: false, scale: 2 },
        ],
      },
    ]);

    setFieldValue(component, 'd1', 1.23);
    fixture.detectChanges();

    expect(component.valid()).toBe(true);
  });

  it('is invalid when a select value is not in the option catalog', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [
          {
            definitionId: 'd1',
            type: 'select',
            label: 'Channel',
            required: false,
            options: [{ id: 'opt-1', label: 'Email' }],
          },
        ],
      },
    ]);

    setFieldValue(component, 'd1', 'opt-9');
    fixture.detectChanges();

    expect(component.valid()).toBe(false);
  });

  it('is valid when a select value is in the option catalog', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [
          {
            definitionId: 'd1',
            type: 'select',
            label: 'Channel',
            required: false,
            options: [{ id: 'opt-1', label: 'Email' }],
          },
        ],
      },
    ]);

    setFieldValue(component, 'd1', 'opt-1');
    fixture.detectChanges();

    expect(component.valid()).toBe(true);
  });

  it('seeds the model from an existing value row and re-emits only the fields the user changes', () => {
    setGroups(
      [
        {
          groupId: 'g1',
          label: 'General',
          definitions: [
            { definitionId: 'text-1', type: 'text', label: 'Nickname', required: false },
            { definitionId: 'bool-1', type: 'boolean', label: 'Consent', required: false },
          ],
        },
      ],
      [
        { definitionId: 'text-1', valueText: 'Alice' },
        { definitionId: 'bool-1', valueBoolean: true },
      ],
    );

    // seeded but untouched → no churn: unchanged optional values are not re-submitted (finding #4)
    expect(component.submissionValues()).toEqual([]);

    // changing one seeded field emits ONLY that field (proving it was seeded to 'Alice' and dirty-tracked)
    component['setValue']('text-1', 'Bob');
    expect(component.submissionValues()).toEqual([{ definitionId: 'text-1', value: 'Bob' }]);
  });

  it('does NOT emit an untouched optional boolean left at its default false', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'General',
        definitions: [
          { definitionId: 'bool-1', type: 'boolean', label: 'Newsletter', required: false },
        ],
      },
    ]);

    // seed is the empty default `false`; the user never toggled it → no spurious valueBoolean=false row
    expect(component.submissionValues()).toEqual([]);
  });

  it('renders one section per group with its label', () => {
    setGroups([
      {
        groupId: 'g1',
        label: 'Shipping details',
        definitions: [{ definitionId: 'd1', type: 'text', label: 'Nickname', required: false }],
      },
    ]);

    const sectionHeadings = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('h3'),
    ).map((el) => el.textContent?.trim());

    expect(sectionHeadings).toEqual(['Shipping details']);
  });

  // Task 2.1 (design.md D3, AC#4) — characterization of submissionValues()
  // against the shared case table BEFORE the migration. Temporary: this
  // block proves today's behavior matches the table; the table itself moves
  // on to drive `buildCustomFieldSubmission()` (task 3.1) and stays green
  // across the whole migration. This describe block is retired once this
  // spec file is rewritten around the presentational component (task 4.1).
  describe('submission set characterization (design D3, AC#4)', () => {
    for (const testCase of CUSTOM_FIELD_SUBMISSION_CASES) {
      it(`matches the pre-migration submissionValues() for: ${testCase.name}`, () => {
        const groups: CustomFieldCaptureGroup[] = [
          { groupId: 'g1', label: 'General', definitions: testCase.definitions },
        ];
        setGroups(groups, [...testCase.rows]);
        for (const [definitionId, value] of Object.entries(testCase.overrides)) {
          setFieldValue(component, definitionId, value);
        }
        fixture.detectChanges();

        expect(component.submissionValues()).toEqual(testCase.expected);
      });
    }
  });
});
