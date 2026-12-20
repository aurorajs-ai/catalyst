/**
 * Regression guard — search-select-family partials on a property WITHOUT a
 * `relationship`.
 *
 * A scalar `array<varchar>` property can declare a relational widget (e.g.
 * `multiple-search-select`) even though it has no `relationship` (real-world
 * case: `o-auth/client.scopeOptions`). The four search-select partials must
 * NOT crash trying to resolve the target aggregate's `displayField`
 * (`it.crossSchema.getTargetDisplayFieldTemplate(it.property.relationship.modulePath)`
 * throws `Cannot read properties of undefined (reading 'modulePath')`).
 *
 * Contract: when there is no `relationship`, the partial renders WITHOUT the
 * `| toOptions:'...'` pipe (the pre-regression behaviour), so codegen completes
 * and the existing module can be regenerated (the user's body is kept via the
 * `.origin` flow).
 */

import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.ts';

import { render } from '../../../src/generator/engine/template-engine.ts';

const SEARCH_SELECT_PARTIALS = [
  'multiple-search-select',
  'search-select',
  'async-search-select',
  'async-multiple-search-select',
] as const;

/** Scalar string array with a relational widget but NO relationship. */
function scalarArrayWithWidget(
  widgetType: (typeof SEARCH_SELECT_PARTIALS)[number],
): Property {
  return {
    arrayOptions: { type: 'varchar' } as Property['arrayOptions'],
    name: 'scopeOptions',
    nullable: true,
    type: 'array',
    widget: { type: widgetType } as Property['widget'],
  };
}

function fieldCtx(property: Property): Record<string, unknown> {
  return {
    colSpan: 'col-span-12',
    propCamel: property.name,
    property,
    propLabel: `o-auth.client.${property.name.charAt(0).toUpperCase()}${property.name.slice(1)}`,
  };
}

describe('frontend codegen — relational widget on a property WITHOUT relationship', () => {
  for (const widget of SEARCH_SELECT_PARTIALS) {
    it(`${widget}.eta does not crash and omits the toOptions pipe`, () => {
      const property = scalarArrayWithWidget(widget);
      let out = '';

      expect(() => {
        out = render(`partials/relationships/${widget}.eta`, fieldCtx(property));
      }).to.not.throw();

      // Without a relationship the options input is named after the property
      // itself (matches the `[value]` binding), NOT the degenerate `Options`
      // that `relSingular + 'Options'` produces when relSingular is empty.
      expect(out).to.include('[options]="scopeOptions()');
      expect(out).to.not.include('toOptions');
    });
  }

  for (const widget of ['multiple-search-select', 'async-multiple-search-select'] as const) {
    it(`${widget}.eta emits no [selected] for a scalar array`, () => {
      const out = render(
        `partials/relationships/${widget}.eta`,
        fieldCtx(scalarArrayWithWidget(widget)),
      );

      expect(out).to.not.include('[selected]');
    });
  }
});
