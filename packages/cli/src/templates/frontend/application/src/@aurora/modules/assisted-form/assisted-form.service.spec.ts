import '@angular/compiler';
import { Component, inject, model, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { disabled, form, FormField, required, type FormValueControl } from '@angular/forms/signals';
import { TranslocoService } from '@jsverse/transloco';
import { vi } from 'vitest';
import { AssistedFormService } from './assisted-form.service';
import type { AssistedFieldDescriptor } from './assisted-form.types';

/** Mimics `au-search-select`: a value control with no `focus()` whose inner trigger is a button. */
@Component({
  selector: 'fake-relation',
  template: `
    <button
      id="owner-trigger"
      type="button"
    >
      pick
    </button>
  `,
})
class FakeRelation implements FormValueControl<string | null> {
  readonly value = model<string | null>(null);
}

interface Model {
  name: string;
  priority: string;
  isUrgent: boolean;
  owner: string | null;
  secret: string;
  internalNote: string;
  tier: string;
  locked: string;
}

const DESCRIPTORS: AssistedFieldDescriptor[] = [
  { name: 'name', kind: 'text', labelKey: 'k.Name', isMasked: false },
  {
    name: 'priority',
    kind: 'enum',
    labelKey: 'k.Priority',
    options: [
      { value: 'NORMAL', labelKey: 'k.Priority.NORMAL' },
      { value: 'EXPRESS', labelKey: 'k.Priority.EXPRESS' },
    ],
    isMasked: false,
  },
  {
    name: 'isUrgent',
    kind: 'boolean',
    labelKey: 'k.IsUrgent',
    options: [{ value: 'true' }, { value: 'false' }],
    isMasked: false,
  },
  { name: 'owner', kind: 'relation', labelKey: 'k.Owner', isMasked: false },
  { name: 'secret', kind: 'text', labelKey: 'k.Secret', isMasked: true },
  { name: 'internalNote', kind: 'text', labelKey: 'k.InternalNote', isMasked: true },
  {
    name: 'tier',
    kind: 'enum',
    labelKey: 'k.Tier',
    options: [
      { value: 'GOLD', labelKey: 'k.Tier.GOLD' },
      { value: 'SILVER', labelKey: 'k.Tier.SILVER' },
    ],
    isMasked: true,
  },
  {
    name: 'locked',
    kind: 'enum',
    labelKey: 'k.Locked',
    options: [{ value: 'A', labelKey: 'k.Locked.A' }],
    isMasked: false,
  },
];

// The host reads these at construction: registration happens in the form's injection context.
let nextFormId = 'tools.sample';
const mode = signal<'new' | 'edit'>('new');

@Component({
  selector: 'sample-form',
  imports: [FormField, FakeRelation],
  template: `
    <input
      id="name"
      [formField]="signalForm.name"
    />
    <select
      id="priority"
      [formField]="signalForm.priority"
    >
      <option value="NORMAL">NORMAL</option>
      <option value="EXPRESS">EXPRESS</option>
    </select>
    <input
      id="isUrgent"
      type="checkbox"
      [formField]="signalForm.isUrgent"
    />
    <fake-relation
      id="owner"
      [formField]="signalForm.owner"
    />
  `,
})
class SampleForm {
  readonly model = signal<Model>({
    name: '',
    priority: 'NORMAL',
    isUrgent: false,
    owner: null,
    secret: 'hunter2',
    internalNote: 'private',
    tier: 'GOLD',
    locked: 'A',
  });
  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    disabled(path.locked, { when: () => true });
  });
  readonly assistedForm = inject(AssistedFormService).register({
    formId: nextFormId,
    mode,
    form: this.signalForm,
    fields: DESCRIPTORS,
  });
}

function mount(formId = 'tools.sample'): ComponentFixture<SampleForm> {
  nextFormId = formId;
  const fixture = TestBed.createComponent(SampleForm);
  fixture.detectChanges();
  return fixture;
}

function el(fixture: ComponentFixture<SampleForm>, id: string): HTMLElement {
  const found = fixture.nativeElement.querySelector(`#${id}`);
  if (!(found instanceof HTMLElement)) throw new Error(`#${id} not rendered`);
  return found;
}

describe('AssistedFormService', () => {
  let registry: AssistedFormService;

  beforeEach(() => {
    mode.set('new');
    TestBed.configureTestingModule({
      providers: [
        { provide: TranslocoService, useValue: { translate: (key: string) => `t:${key}` } },
      ],
    });
    registry = TestBed.inject(AssistedFormService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  describe('without an open form', () => {
    it('reports no open form and changes nothing', () => {
      expect(registry.snapshot()).toBeNull();
      expect(registry.patch([{ field: 'priority', value: 'EXPRESS' }])).toBeNull();
      expect(registry.focus('name')).toBe(false);
    });
  });

  describe('registration', () => {
    it('exposes the registered form and unregisters it when the form closes', () => {
      const fixture = mount();
      expect(registry.snapshot()?.formId).toBe('tools.sample');

      fixture.destroy();

      expect(registry.snapshot()).toBeNull();
      expect(registry.patch([{ field: 'priority', value: 'EXPRESS' }])).toBeNull();
    });

    it('reports isOpen reactively: false, true while registered, false after the form closes', () => {
      expect(registry.isOpen()).toBe(false);
      const fixture = mount();
      expect(registry.isOpen()).toBe(true);

      fixture.destroy();

      expect(registry.isOpen()).toBe(false);
    });

    it('lets a newer registration replace the slot', () => {
      mount('tools.first');
      mount('tools.second');

      expect(registry.snapshot()?.formId).toBe('tools.second');
    });

    it('hands out an identity that tells one registration from another, even for the same formId', () => {
      expect(registry.currentRegistration()).toBeNull();
      const first = mount('tools.same');
      const firstToken = registry.currentRegistration();
      expect(firstToken).not.toBeNull();
      expect(registry.currentRegistration()).toBe(firstToken);

      mount('tools.same');

      expect(registry.currentRegistration()).not.toBe(firstToken);
      first.destroy();
      expect(registry.currentRegistration()).not.toBeNull();
    });

    it('keeps the newer registration when the replaced form closes afterwards', () => {
      const first = mount('tools.first');
      mount('tools.second');

      first.destroy();

      expect(registry.snapshot()?.formId).toBe('tools.second');
    });
  });

  describe('snapshot', () => {
    it('reports mode, live values, translated labels, options, errors and empty required fields', () => {
      const fixture = mount();
      mode.set('edit');
      fixture.componentInstance.signalForm.priority().value.set('EXPRESS');

      const snapshot = registry.snapshot();
      const byName = Object.fromEntries((snapshot?.fields ?? []).map((f) => [f.name, f]));

      expect(snapshot?.mode).toBe('edit');
      expect(byName['priority']).toMatchObject({
        label: 't:k.Priority',
        kind: 'enum',
        value: 'EXPRESS',
        options: [
          { value: 'NORMAL', label: 't:k.Priority.NORMAL' },
          { value: 'EXPRESS', label: 't:k.Priority.EXPRESS' },
        ],
        isMasked: false,
        errors: [],
      });
      expect(byName['name']).toMatchObject({
        isRequired: true,
        isEmpty: true,
        errors: ['required'],
      });
      expect(byName['isUrgent']).toMatchObject({
        value: false,
        isEmpty: false,
        options: [
          { value: 'true', label: 't:Yes' },
          { value: 'false', label: 't:No' },
        ],
      });
    });

    it('reports a disabled field as disabled and an enabled one as enabled', () => {
      mount();

      const byName = Object.fromEntries(
        (registry.snapshot()?.fields ?? []).map((f) => [f.name, f]),
      );

      expect(byName['locked']?.isDisabled).toBe(true);
      expect(byName['priority']?.isDisabled).toBe(false);
    });

    it('follows later edits instead of caching', () => {
      const fixture = mount();
      fixture.componentInstance.signalForm.name().value.set('Ada');

      const field = registry.snapshot()?.fields.find((f) => f.name === 'name');

      expect(field).toMatchObject({ value: 'Ada', isEmpty: false, errors: [] });
    });

    it('carries no value or options for masked fields, whatever the user typed', () => {
      const fixture = mount();
      fixture.componentInstance.signalForm.secret().value.set('typed-by-user');

      const fields = registry.snapshot()?.fields ?? [];
      const masked = fields.filter((f) => f.isMasked);

      expect(masked.map((f) => f.name)).toEqual(['secret', 'internalNote', 'tier']);
      for (const field of masked) {
        expect('value' in field).toBe(false);
        expect(field.options).toEqual([]);
      }
      expect(JSON.stringify(registry.snapshot())).not.toContain('typed-by-user');
      expect(JSON.stringify(registry.snapshot())).not.toContain('private');
    });
  });

  describe('patch', () => {
    it('writes an exact enum option and reports it as written', () => {
      const fixture = mount();

      const result = registry.patch([{ field: 'priority', value: 'EXPRESS' }]);

      expect(result).toEqual({ written: ['priority'], dropped: [] });
      expect(fixture.componentInstance.signalForm.priority().value()).toBe('EXPRESS');
    });

    it('turns a boolean option into a boolean', () => {
      const fixture = mount();

      registry.patch([{ field: 'isUrgent', value: 'true' }]);

      expect(fixture.componentInstance.signalForm.isUrgent().value()).toBe(true);
    });

    it('marks the written field, and so the form, dirty', () => {
      const fixture = mount();
      const { signalForm } = fixture.componentInstance;
      expect(signalForm().dirty()).toBe(false);

      registry.patch([{ field: 'priority', value: 'EXPRESS' }]);

      expect(signalForm.priority().dirty()).toBe(true);
      expect(signalForm().dirty()).toBe(true);
    });

    it('leaves the form pristine when every value is dropped', () => {
      const fixture = mount();

      registry.patch([
        { field: 'priority', value: 'urgent' },
        { field: 'locked', value: 'A' },
      ]);

      expect(fixture.componentInstance.signalForm().dirty()).toBe(false);
    });

    it('drops a disabled field, keeps its value and does not report it as written', () => {
      const fixture = mount();

      const result = registry.patch([{ field: 'locked', value: 'A' }]);

      expect(result).toEqual({ written: [], dropped: ['locked'] });
      expect(fixture.componentInstance.signalForm.locked().dirty()).toBe(false);
    });

    it('drops a value outside the options and keeps the previous one', () => {
      const fixture = mount();

      const result = registry.patch([
        { field: 'priority', value: 'urgent' },
        { field: 'priority', value: 'express' },
        { field: 'isUrgent', value: 'maybe' },
      ]);

      expect(result).toEqual({ written: [], dropped: ['priority', 'priority', 'isUrgent'] });
      expect(fixture.componentInstance.signalForm.priority().value()).toBe('NORMAL');
      expect(fixture.componentInstance.signalForm.isUrgent().value()).toBe(false);
    });

    it('never writes text, relation or masked fields', () => {
      const fixture = mount();

      const result = registry.patch([
        { field: 'name', value: 'Ada' },
        { field: 'owner', value: 'abc' },
        { field: 'secret', value: 'x' },
        { field: 'tier', value: 'SILVER' },
      ]);

      expect(result?.written).toEqual([]);
      expect(result?.dropped).toEqual(['name', 'owner', 'secret', 'tier']);
      expect(fixture.componentInstance.signalForm.tier().value()).toBe('GOLD');
      expect(fixture.componentInstance.signalForm.name().value()).toBe('');
    });

    it('drops a field the form does not have and still writes the valid ones', () => {
      const fixture = mount();

      const result = registry.patch([
        { field: 'ghost', value: 'x' },
        { field: 'priority', value: 'EXPRESS' },
      ]);

      expect(result).toEqual({ written: ['priority'], dropped: ['ghost'] });
      expect(fixture.componentInstance.signalForm.priority().value()).toBe('EXPRESS');
    });
  });

  describe('focus', () => {
    it('puts the keyboard focus on a native text control', () => {
      const fixture = mount();

      expect(registry.focus('name')).toBe(true);

      expect(document.activeElement).toBe(el(fixture, 'name'));
    });

    it('falls back to the first tabbable descendant when the bound element is not focusable', () => {
      const fixture = mount();

      expect(registry.focus('owner')).toBe(true);

      expect(document.activeElement).toBe(el(fixture, 'owner-trigger'));
    });

    it('highlights a fixed-option selector without moving the focus', () => {
      const fixture = mount();
      el(fixture, 'name').focus();

      expect(registry.focus('priority')).toBe(true);

      expect(el(fixture, 'priority').classList.contains('ring-2')).toBe(true);
      expect(document.activeElement).toBe(el(fixture, 'name'));
    });

    it('changes nothing for a field the form does not have', () => {
      const fixture = mount();

      expect(registry.focus('ghost')).toBe(false);

      expect(fixture.nativeElement.querySelector('.ring-2')).toBeNull();
    });
  });

  describe('highlight', () => {
    const isHighlighted = (fixture: ComponentFixture<SampleForm>, id: string) =>
      el(fixture, id).classList.contains('ring-2');

    it('highlights the field a patch wrote and survives that write', () => {
      const fixture = mount();

      registry.patch([{ field: 'priority', value: 'EXPRESS' }]);
      TestBed.tick();

      expect(isHighlighted(fixture, 'priority')).toBe(true);
    });

    it('highlights the last field of a multi-field patch', () => {
      const fixture = mount();

      registry.patch([
        { field: 'priority', value: 'EXPRESS' },
        { field: 'isUrgent', value: 'true' },
      ]);
      TestBed.tick();

      expect(isHighlighted(fixture, 'priority')).toBe(false);
      expect(isHighlighted(fixture, 'isUrgent')).toBe(true);
    });

    it('is removed when the value of the highlighted field changes', () => {
      const fixture = mount();
      registry.patch([{ field: 'priority', value: 'EXPRESS' }]);
      TestBed.tick();

      fixture.componentInstance.signalForm.priority().value.set('NORMAL');
      TestBed.tick();

      expect(isHighlighted(fixture, 'priority')).toBe(false);
    });

    it('is kept when another field changes', () => {
      const fixture = mount();
      registry.patch([{ field: 'priority', value: 'EXPRESS' }]);
      TestBed.tick();

      fixture.componentInstance.signalForm.name().value.set('Ada');
      TestBed.tick();

      expect(isHighlighted(fixture, 'priority')).toBe(true);
    });

    it('moves to another field, leaving only the second highlighted', () => {
      const fixture = mount();
      registry.focus('priority');

      registry.focus('isUrgent');

      expect(isHighlighted(fixture, 'priority')).toBe(false);
      expect(isHighlighted(fixture, 'isUrgent')).toBe(true);
    });

    it('is removed by clearHighlight()', () => {
      const fixture = mount();
      registry.focus('priority');

      registry.clearHighlight();

      expect(isHighlighted(fixture, 'priority')).toBe(false);
    });

    it('is removed when the form closes', () => {
      const fixture = mount();
      registry.focus('priority');
      const element = el(fixture, 'priority');

      fixture.destroy();

      expect(element.classList.contains('ring-2')).toBe(false);
    });

    it('is not removed by the passing of time', () => {
      vi.useFakeTimers();
      const fixture = mount();
      registry.focus('priority');

      vi.advanceTimersByTime(60 * 60 * 1000);
      TestBed.tick();

      expect(isHighlighted(fixture, 'priority')).toBe(true);
    });
  });
});
