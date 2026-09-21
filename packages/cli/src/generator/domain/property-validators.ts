/**
 * Angular ReactiveForms validator generation from Property metadata.
 * Each helper returns stringified validator expressions ready to emit verbatim.
 */

import type { Property } from './model.js';

/**
 * Value types whose control value satisfies Signal Forms' `ValueWithLengthOrSize`
 * (has a `.length`): string-backed scalars and arrays. Length validators
 * (`minLength`/`maxLength`) are only emitted for these.
 */
const LENGTH_BEARING_TYPES = new Set(['array', 'char', 'encrypted', 'password', 'secret', 'text', 'varchar']);

/**
 * Build the list of Angular `Validators.*` expressions for the generated form control.
 *
 * Primary-key ids (`type === 'id'` with no `widget`) are opaque and never editable — they
 * skip validators entirely. In `new` mode `useGraphqlCreate` auto-generates the UUID; in
 * `edit` mode the id comes intact from the resolver. Validators here would only fight
 * the framework.
 *
 * Foreign-key ids (`type === 'id'` WITH a `widget`, e.g. `select` / `grid-select-element`
 * since SPEC-09) ARE user-editable, so they get the normal validators.
 */
export function getValidators(property: Property): string[] {
  if (property.type === 'id' && !property.widget) return [];

  // Defense in depth (non-editable-field-codegen, design.md D2): the form
  // filters already drop a `readOnly: true` property before it reaches a
  // control, so this never fires in the generated form today — but any other
  // caller of this helper must not emit a validator no control can satisfy.
  // NOTE: createOnly is deliberately NOT checked here — it gets full
  // validators in BOTH modes (add-create-only-property-semantics); only the
  // generated form's edit-mode `disabled()` restricts it, never a dropped
  // validator.
  if (property.readOnly) return [];

  // Many-to-many relationship — FormControl holds `string[]` of FK ids.
  // Non-nullable means "at least one selection"; Angular's built-in
  // `Validators.required` rejects null but accepts `[]`, so pair it with
  // `arrayMinLengthValidator(1)` (hand-authored in @aurora/validators).
  if (property.relationship?.type === 'many-to-many') {
    return property.nullable
      ? []
      : ['Validators.required', 'arrayMinLengthValidator(1)'];
  }

  const validators: string[] = [];

  if (!property.nullable && property.type !== 'boolean') {
    validators.push('Validators.required');
  }

  if (property.maxLength) {
    validators.push(`Validators.maxLength(${property.maxLength})`);
  }

  if (property.minLength) {
    validators.push(`Validators.minLength(${property.minLength})`);
  }

  if (property.length !== undefined && property.length > 0) {
    validators.push(`Validators.minLength(${property.length})`, `Validators.maxLength(${property.length})`);
  }

  return validators;
}

/**
 * Build the list of Signal Forms (`@angular/forms/signals`) validator statements
 * for a control's schema callback. The Angular 22 counterpart of {@link getValidators}:
 * instead of `Validators.*` instances passed to a `FormControl`, Signal Forms expresses
 * validation as function calls (`required(path)`, `maxLength(path, n)`) inside the
 * `new SignalFormControl(default, (path) => { ... })` schema callback.
 *
 * `pathVar` is the callback parameter name the statements reference (default `'path'`).
 *
 * Non-nullable many-to-many controls hold `string[]`; "at least one selection" is
 * expressed with `minLength(path, 1)` — Signal Forms `minLength` operates on arrays
 * (`ValueWithLengthOrSize`), replacing the hand-authored `arrayMinLengthValidator(1)`.
 */
export function getSignalFormValidators(property: Property, pathVar = 'path'): string[] {
  if (property.type === 'id' && !property.widget) return [];

  // Defense in depth (non-editable-field-codegen, design.md D2) — see the
  // matching guard in `getValidators` above. createOnly is deliberately NOT
  // checked here — see the note there.
  if (property.readOnly) return [];

  if (property.relationship?.type === 'many-to-many') {
    return property.nullable ? [] : [`required(${pathVar})`, `minLength(${pathVar}, 1)`];
  }

  const validators: string[] = [];

  if (!property.nullable && property.type !== 'boolean') {
    // add-encrypted-property-type design.md D6: an empty `encrypted` value
    // means "keep the stored value" in edit mode — the control must stay
    // editable and MUST NOT block submit there. `required` therefore only
    // applies in create mode (the effective mode expression mirrors the
    // `createOnly` `disabled()` rule the form templates already emit).
    validators.push(
      property.type === 'encrypted'
        ? `required(${pathVar}, { when: () => (this.transportMode() ?? this.mode()) !== 'edit' })`
        : `required(${pathVar})`,
    );
  }

  // Signal Forms `minLength`/`maxLength` are constrained to `ValueWithLengthOrSize`
  // (string | array). Only emit them for length-bearing value types — on a
  // numeric/date/enum/id control (default `null`) the rule would not type-check.
  // The classic `Validators.*` had no such value constraint, so this guard is
  // new with the Signal Forms migration. (m2m string[] is handled above.)
  if (LENGTH_BEARING_TYPES.has(property.type)) {
    if (property.maxLength) {
      validators.push(`maxLength(${pathVar}, ${property.maxLength})`);
    }

    if (property.minLength) {
      validators.push(`minLength(${pathVar}, ${property.minLength})`);
    }

    if (property.length !== undefined && property.length > 0) {
      validators.push(`minLength(${pathVar}, ${property.length})`, `maxLength(${pathVar}, ${property.length})`);
    }
  }

  return validators;
}

/**
 * Distinct Signal Forms validator function names a property uses (e.g.
 * `['required', 'maxLength']`). Templates union these across a form's controls to
 * build the `@angular/forms/signals` import — only the validators actually used.
 */
export function getSignalFormValidatorNames(property: Property): string[] {
  const names = getSignalFormValidators(property).map((statement) =>
    statement.slice(0, statement.indexOf('(')),
  );
  return [...new Set(names)];
}
