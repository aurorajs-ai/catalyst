import {
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  Service,
  signal,
  type EffectRef,
} from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import type {
  AssistedFieldDescriptor,
  AssistedFieldOption,
  AssistedFieldState,
  AssistedFormPatchResult,
  AssistedFormRegistration,
  AssistedFormRegistrationToken,
  AssistedFormSnapshot,
  AssistedFormSnapshotField,
} from './assisted-form.types';

/**
 * Literal on purpose: Tailwind finds a class only when it appears whole in a scanned source file,
 * and the highlight is added at runtime to an element the registry does not own.
 */
const HIGHLIGHT_CLASSES = ['ring-2', 'ring-primary', 'ring-offset-2', 'rounded-md'];

/** Generic yes / no labels of the root catalog, which the app always loads. */
const BOOLEAN_LABEL_KEYS: Record<string, string> = {
  true: 'Yes',
  false: 'No',
};

const TABBABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type=hidden])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

interface Slot {
  formId: string;
  mode: AssistedFormRegistration['mode'];
  fields: AssistedFieldDescriptor[];
  /** The state of a field of the registered form, `undefined` when the form has no such field. */
  field(name: string): AssistedFieldState | undefined;
  injector: Injector;
}

interface Highlight {
  element: HTMLElement;
  watcher: EffectRef;
}

/**
 * Registry of the form that is open right now. A form that takes part registers itself from its
 * injection context and is unregistered with it; the registry then offers three operations over
 * it: a snapshot, a validated patch and a focus. It knows only what the registration declares.
 *
 * @rule BR-TOOLS-ASSISTANT-USAGE-005 — assistance inside the open form: only fixed-option
 *   selectors are written, never masked fields, never saved.
 */
@Service()
export class AssistedFormService {
  private readonly transloco = inject(TranslocoService);
  private readonly currentSlot = signal<Slot | null>(null);
  private highlight: Highlight | null = null;

  /** A form is registered right now. Reactive, so a caller can wait for a form that is still loading. */
  readonly isOpen = computed(() => this.currentSlot() !== null);

  /**
   * Must run in an injection context (the form's constructor or field initializer). The newest
   * registration replaces the slot; closing a replaced form leaves the newer one in place.
   */
  register<TModel>(registration: AssistedFormRegistration<TModel>): void {
    const slot: Slot = {
      formId: registration.formId,
      mode: registration.mode,
      fields: registration.fields,
      field: (name) => {
        const accessor: unknown = Reflect.get(registration.form, name);
        return isFieldAccessor(accessor) ? accessor() : undefined;
      },
      injector: inject(Injector),
    };
    this.clearHighlight();
    this.currentSlot.set(slot);
    inject(DestroyRef).onDestroy(() => {
      if (this.currentSlot() !== slot) return;
      this.clearHighlight();
      this.currentSlot.set(null);
    });
  }

  /**
   * Identity of the form that is open now, `null` when none is. A caller that acts later (an
   * answer that arrives after the question) compares it to know the form is still the same one.
   */
  currentRegistration(): AssistedFormRegistrationToken | null {
    return this.currentSlot();
  }

  /** `null` when no form is open. Computed from the live form on every call. */
  snapshot(): AssistedFormSnapshot | null {
    const slot = this.currentSlot();
    if (!slot) return null;
    return {
      formId: slot.formId,
      mode: slot.mode(),
      fields: slot.fields.map((descriptor) =>
        this.snapshotField(descriptor, slot.field(descriptor.name)),
      ),
    };
  }

  /**
   * Writes each value that is one of the live options of an unmasked, enabled `enum` or `boolean`
   * field and marks it dirty (a write through the state does not, and Save waits for dirty);
   * everything else is dropped. Highlights the last field written. `null` when no form is open.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-005 — exact option match, nothing else is written.
   */
  patch(values: readonly { field: string; value: string }[]): AssistedFormPatchResult | null {
    const slot = this.currentSlot();
    if (!slot) return null;
    const written: string[] = [];
    const dropped: string[] = [];
    for (const { field, value } of values) {
      const descriptor = slot.fields.find((candidate) => candidate.name === field);
      const state = slot.field(field);
      const option = descriptor?.options?.find((candidate) => candidate.value === value);
      const isWritable =
        descriptor !== undefined &&
        !descriptor.isMasked &&
        (descriptor.kind === 'enum' || descriptor.kind === 'boolean');
      if (!isWritable || !state || state.disabled() || !option) {
        dropped.push(field);
        continue;
      }
      state.value.set(descriptor.kind === 'boolean' ? option.value === 'true' : option.value);
      state.markAsDirty();
      if (!written.includes(field)) written.push(field);
    }
    const last = written.at(-1);
    if (last !== undefined) this.highlightField(slot, last);
    return { written, dropped };
  }

  /**
   * Fixed-option selectors are highlighted; any other field receives the keyboard focus.
   * `false` when no form is open or the field is not in it.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-005 — focusing never writes.
   */
  focus(field: string): boolean {
    const slot = this.currentSlot();
    const descriptor = slot?.fields.find((candidate) => candidate.name === field);
    const state = slot?.field(field);
    if (!slot || !descriptor || !state) return false;
    if (descriptor.kind === 'enum' || descriptor.kind === 'boolean') {
      return this.highlightField(slot, field);
    }
    return this.focusControl(state);
  }

  clearHighlight(): void {
    if (!this.highlight) return;
    this.highlight.element.classList.remove(...HIGHLIGHT_CLASSES);
    this.highlight.watcher.destroy();
    this.highlight = null;
  }

  private snapshotField(
    descriptor: AssistedFieldDescriptor,
    state: AssistedFieldState | undefined,
  ): AssistedFormSnapshotField {
    const value = state?.value();
    const field: AssistedFormSnapshotField = {
      name: descriptor.name,
      label: this.transloco.translate(descriptor.labelKey),
      kind: descriptor.kind,
      options: descriptor.isMasked
        ? []
        : (descriptor.options ?? []).map((option) => ({
            value: option.value,
            label: this.optionLabel(descriptor, option),
          })),
      isMasked: descriptor.isMasked,
      isDisabled: state?.disabled() ?? false,
      isRequired: state?.required() ?? false,
      isEmpty: isEmptyValue(value),
      errors: state?.errors().map((error) => error.kind) ?? [],
    };
    if (!descriptor.isMasked) field.value = value;
    return field;
  }

  private optionLabel(descriptor: AssistedFieldDescriptor, option: AssistedFieldOption): string {
    const key =
      option.labelKey ??
      (descriptor.kind === 'boolean' ? BOOLEAN_LABEL_KEYS[option.value] : undefined);
    return key ? this.transloco.translate(key) : option.value;
  }

  private focusControl(state: AssistedFieldState): boolean {
    const element = state.formFieldBindings()[0]?.element;
    if (!element) return false;
    state.focusBoundControl();
    // Value controls that are not native inputs (search-select, hlm-select) leave the focus on
    // the body: reach their trigger through the first tabbable descendant of the bound element.
    if (!element.contains(document.activeElement)) {
      element.querySelector<HTMLElement>(TABBABLE_SELECTOR)?.focus();
    }
    return true;
  }

  private highlightField(slot: Slot, field: string): boolean {
    const state = slot.field(field);
    const element = state?.formFieldBindings()[0]?.element;
    if (!state || !element) return false;
    this.clearHighlight();
    element.classList.add(...HIGHLIGHT_CLASSES);
    // Recorded after the write, so the patch's own write does not clear its highlight.
    const recorded = state.value();
    const watcher = effect(
      () => {
        if (state.value() !== recorded) this.clearHighlight();
      },
      { injector: slot.injector },
    );
    this.highlight = { element, watcher };
    return true;
  }
}

function isFieldAccessor(value: unknown): value is () => AssistedFieldState {
  return typeof value === 'function';
}

function isEmptyValue(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  );
}
