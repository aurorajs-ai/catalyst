/**
 * Angular ReactiveForms validator generation from Property metadata.
 *
 * Each helper returns stringified validator expressions (e.g.
 * `Validators.required`, `Validators.maxLength(50)`) ready to be emitted
 * verbatim into generated form components.
 */

import type { Property } from './model.js';

/**
 * Build the list of Angular `Validators.*` expressions that the generated
 * form control for `property` should receive.
 *
 * PK fields (`type === 'id'`) are opaque to the user and never editable in
 * the form. In `new` mode the `useGraphqlCreate` composable auto-generates
 * the UUID when the payload ships an empty id; in `edit` mode the id comes
 * intact from the resolver. Validators on id would only fight the framework
 * and never guard real user input, so they are skipped entirely.
 */
export function getValidators(property: Property): string[] {
  if (property.type === 'id') return [];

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
  if (property.length) {
    validators.push(`Validators.minLength(${property.length})`);
    validators.push(`Validators.maxLength(${property.length})`);
  }

  return validators;
}
