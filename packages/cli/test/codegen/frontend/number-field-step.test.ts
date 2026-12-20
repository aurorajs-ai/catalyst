/**
 * `partials/fields/number-field.eta` — `step` attribute emission.
 *
 * `<input type="number">` only accepts values that are exact multiples of
 * `step`, so a `step` coarser than the property's actual scale silently
 * blocks Save for any value with more decimal digits than the step allows.
 * Measured on `common/country`'s `latitude` (`decimals: [9, 7]`,
 * `42.550331`): the browser reported "the two nearest valid values are 42.55
 * and 42.56" because the template hardcoded `step="0.01"` for every decimal.
 *
 * See the `frontend-module-generator` spec's "number-field emits a step
 * matching the property's declared scale" requirement.
 */

import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.ts';

import { render } from '../../../src/generator/engine/template-engine.ts';

function labelCtx(property: Property): Record<string, unknown> {
  return {
    colSpan: 'col-span-12 md:col-span-4',
    propCamel: property.name,
    property,
    propLabel: `common.country.${property.name.charAt(0).toUpperCase()}${property.name.slice(1)}`,
  };
}

describe('frontend codegen — partials/fields/number-field.eta step attribute', () => {
  it('emits step="0.0000001" for decimal with decimals: [9, 7]', () => {
    const out = render(
      'partials/fields/number-field.eta',
      labelCtx({ decimals: [9, 7], name: 'latitude', nullable: false, type: 'decimal' }),
    );

    expect(out).to.include('step="0.0000001"');
  });

  it('emits step="0.0001" for decimal with decimals: [10, 4]', () => {
    const out = render(
      'partials/fields/number-field.eta',
      labelCtx({ decimals: [10, 4], name: 'amount', nullable: false, type: 'decimal' }),
    );

    expect(out).to.include('step="0.0001"');
  });

  it('emits step="0.01" for decimal with decimals: [5, 2]', () => {
    const out = render(
      'partials/fields/number-field.eta',
      labelCtx({ decimals: [5, 2], name: 'price', nullable: false, type: 'decimal' }),
    );

    expect(out).to.include('step="0.01"');
  });

  it('emits step="0.01" for decimal with no decimals', () => {
    const out = render(
      'partials/fields/number-field.eta',
      labelCtx({ name: 'valueNumber', nullable: true, type: 'decimal' }),
    );

    expect(out).to.include('step="0.01"');
  });

  it('emits step="0.01" for float', () => {
    const out = render(
      'partials/fields/number-field.eta',
      labelCtx({ name: 'score', nullable: true, type: 'float' }),
    );

    expect(out).to.include('step="0.01"');
  });

  it('emits step="1" for int', () => {
    const out = render(
      'partials/fields/number-field.eta',
      labelCtx({ name: 'quantity', nullable: false, type: 'int' }),
    );

    expect(out).to.include('step="1"');
  });
});
