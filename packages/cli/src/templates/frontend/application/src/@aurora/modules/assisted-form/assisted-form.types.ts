import type { Signal } from '@angular/core';
import type { FieldTree, FormFieldBinding, ValidationError } from '@angular/forms/signals';

/**
 * `enum` and `boolean` are the fixed-option selectors the assistant may write; `text` and
 * `relation` are focused only; `other` is any field the form renders that is none of those.
 */
export type AssistedFieldKind = 'enum' | 'boolean' | 'text' | 'relation' | 'other';

export interface AssistedFieldOption {
  /** Wire encoding: the enum literal, or `'true'` / `'false'` for a boolean. */
  value: string;
  /** Absent for a boolean: the registry labels it with a translated yes / no. */
  labelKey?: string;
}

export interface AssistedFieldDescriptor {
  /** Key of the field in the form's `signalForm`. */
  name: string;
  kind: AssistedFieldKind;
  /** i18n key of the field label. */
  labelKey: string;
  /** Enum and boolean fields only. */
  options?: AssistedFieldOption[];
  /** `password`, `encrypted` or `hasAssistant: false`: the snapshot carries no value or options. */
  isMasked: boolean;
}

/**
 * The part of a Signal Forms field state the registry reads. A structural subset instead of
 * `FieldState<T>`, so a form of any model fits without a cast.
 */
export interface AssistedFieldState {
  readonly value: { (): unknown; set(value: unknown): void };
  readonly errors: Signal<readonly ValidationError[]>;
  readonly required: Signal<boolean>;
  readonly disabled: Signal<boolean>;
  readonly formFieldBindings: Signal<readonly FormFieldBinding[]>;
  focusBoundControl(): void;
  markAsDirty(): void;
}

/** Opaque identity of one registration: two forms with the same `formId` still differ. */
export interface AssistedFormRegistrationToken {
  readonly formId: string;
}

export interface AssistedFormRegistration<TModel = unknown> {
  /** `<bc>.<module>`, the chapter-id convention. */
  formId: string;
  /** Passed as the signal, never read at registration: reading an input there throws NG0950. */
  mode: Signal<'new' | 'edit'>;
  /** The form's `signalForm`. */
  form: FieldTree<TModel>;
  fields: AssistedFieldDescriptor[];
}

export interface AssistedFormSnapshotOption {
  value: string;
  label: string;
}

/** Same shape as the `ToolsAssistantFormFieldInput` wire input. */
export interface AssistedFormSnapshotField {
  name: string;
  label: string;
  kind: AssistedFieldKind;
  /** Empty for a masked field. */
  options: AssistedFormSnapshotOption[];
  /** Absent for a masked field. */
  value?: unknown;
  isMasked: boolean;
  /** A disabled field is never written. */
  isDisabled: boolean;
  isRequired: boolean;
  isEmpty: boolean;
  /** The `kind` of each validation error. */
  errors: string[];
}

export interface AssistedFormSnapshot {
  formId: string;
  mode: 'new' | 'edit';
  fields: AssistedFormSnapshotField[];
}

export interface AssistedFormPatchResult {
  /** Fields that now hold the given value, in the order of the patch. */
  written: string[];
  /** Fields whose value was refused: unknown, not a fixed-option selector, masked, disabled or not an option. */
  dropped: string[];
}
