/**
 * Behavioral parity between `isFormFieldRenderable`
 * (`src/generator/domain/property-filters.ts`) — the predicate that decides
 * whether `form-body.eta` even considers a property for dispatch — and what
 * the template actually renders. Driven off `PROPERTY_TYPE` and `WidgetType`
 * themselves: a new member of either enum is automatically exercised,
 * rather than requiring someone to remember to extend a hand-picked list.
 *
 * `isFormFieldRenderable` ends with `hasFormFieldDispatchBranch`, its own
 * restatement of `dispatchField`'s branch table in a different language (a
 * TypeScript `Set` here, an `if`/`else` chain there) — nothing forces them to
 * agree except this test. It catches an OVER-claim: the `Set` says a branch
 * exists that `dispatchField` does not actually have, so the property passes
 * the gate but `dispatchField` renders nothing. It cannot catch the opposite
 * UNDER-claim (a new `dispatchField` branch the `Set` never learns about),
 * because `isFormFieldRenderable` would still return `false` and the gate
 * drops the property before `dispatchField` ever runs — both sides agree,
 * silently, on the wrong answer.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import { PROPERTY_TYPE } from '../../../src/generator/domain/config.js';
import { isFormFieldRenderable } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATE_FORM_BODY = `${getTemplatesDir()}/partials/form/form-body.eta`;
const TARGET_FIELD_NAME = 'target';
const TARGET_MODULE_NAME = 'target';

function schemaWithProperty(property: Property): ModuleDefinitionSchema {
  return {
    aggregateName: 'DispatchParityTarget',
    aggregateProperties: [property],
    boundedContextName: 'dispatch-parity',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: TARGET_MODULE_NAME,
    moduleNames: 'targets',
  };
}

/**
 * `isFormFieldRenderable` reads only `moduleName`/`property.type`/
 * `property.widget` — neither axis needs GENDER, RELATIONSHIP_TYPE, i18n, or
 * a real relationship target, so the template data carries only what
 * form-body.eta itself reads.
 */
function renderFormBody(property: Property): string {
  return render(TEMPLATE_FORM_BODY, {
    propertyType: PROPERTY_TYPE,
    schema: schemaWithProperty(property),
    widgetType: WidgetType,
  });
}

function wasFieldRendered(rendered: string): boolean {
  return rendered.includes(`signalForm.${TARGET_FIELD_NAME}`);
}

describe('frontend codegen — isFormFieldRenderable tracks form-body.eta dispatch', () => {
  describe('by property.type, no widget', () => {
    for (const type of Object.values(PROPERTY_TYPE)) {
      it(`${type}: isFormFieldRenderable matches the actual dispatch`, () => {
        const property = {
          arrayOptions: type === PROPERTY_TYPE.ARRAY ? { type: PROPERTY_TYPE.VARCHAR } : undefined,
          enumOptions: type === PROPERTY_TYPE.ENUM ? ['OPTION_A'] : undefined,
          name: TARGET_FIELD_NAME,
          nullable: true,
          relationship:
            type === PROPERTY_TYPE.RELATIONSHIP
              ? { type: 'many-to-one' }
              : undefined,
          type,
        } as unknown as Property;

        const rendered = wasFieldRendered(renderFormBody(property));
        expect(isFormFieldRenderable(TARGET_MODULE_NAME, property)).to.equal(rendered);
      });
    }

    it('witness — the array/enum combination (not its own PROPERTY_TYPE member) also renders', () => {
      const property = {
        arrayOptions: { enumOptions: ['OPTION_A'], type: PROPERTY_TYPE.ENUM },
        name: TARGET_FIELD_NAME,
        nullable: true,
        type: PROPERTY_TYPE.ARRAY,
      } as unknown as Property;

      expect(isFormFieldRenderable(TARGET_MODULE_NAME, property)).to.equal(true);
      expect(wasFieldRendered(renderFormBody(property))).to.equal(true);
    });
  });

  describe('by widget.type', () => {
    for (const widgetType of Object.values(WidgetType)) {
      it(`${widgetType}: isFormFieldRenderable matches the actual dispatch`, () => {
        const property = {
          name: TARGET_FIELD_NAME,
          nullable: true,
          type: widgetType === WidgetType.COLOR_PICKER ? PROPERTY_TYPE.VARCHAR : PROPERTY_TYPE.ID,
          widget: { property: {} as Property, type: widgetType },
        } as unknown as Property;

        const rendered = wasFieldRendered(renderFormBody(property));
        expect(isFormFieldRenderable(TARGET_MODULE_NAME, property)).to.equal(rendered);
      });
    }
  });
});
