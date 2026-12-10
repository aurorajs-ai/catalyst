/**
 * T-109 — the detail shell (`view-frame.eta` / `view-frame-tabbed.eta`) must
 * bind `<rel>Options` on `<au-<mod>-form>` if and only if the form component
 * declares that input. Before this fix the shell computed `ccRelMeta` from
 * `aggregateProperties` filtered only on `p.relationship &&
 * RELATIONAL_TYPES.has(p.widget?.type)` — it never consulted
 * `isFormFieldRenderable`, the SAME predicate the form component's own
 * `emittedFormFields`/`relationalFields` chain is built on
 * (harden-frontend-form-field-emission-parity, T-102). A one-to-many
 * relationship WITH a relational widget (`isAllowProperty`'s
 * `allowOneToManyRelationShip` defaults to false) passed the shell's looser
 * filter but was dropped by the form, so the shell emitted
 * `[<rel>Options]="<rel>Options()"` onto a component that declared no such
 * input — NG8002, a compile error.
 *
 * Driven off `WidgetType` itself (every RELATIONAL_TYPES member across both
 * shell partials) crossed with a relationship type the predicate ALLOWS
 * (`many-to-one`, the control case — a binding must still be emitted) and
 * one it REJECTS by default (`one-to-many`, the regression case — no
 * binding). `isFormFieldRenderable` is the independent oracle: both the form
 * component AND the two shell partials are asserted against it directly, so
 * a future edit that re-separates either side from the shared predicate
 * fails here, not just a hand-picked mutual-agreement check.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import { PROPERTY_TYPE } from '../../../src/generator/domain/config.js';
import { isFormFieldRenderable } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATE_VIEW_FRAME = `${getTemplatesDir()}/partials/form/view-frame.eta`;
const TEMPLATE_VIEW_FRAME_TABBED = `${getTemplatesDir()}/partials/form/view-frame-tabbed.eta`;
const TEMPLATE_FORM = `${getTemplatesDir()}/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`;

const TARGET_MODULE_NAME = 'target';
const REL_FIELD_NAME = 'item';

// Every widget both shell partials and the form component treat as
// "relational" (RELATIONAL_TYPES in all three templates) — the full
// WidgetType enum minus color-picker and the two string-list widgets (no
// relation binding) and grid-elements-manager (disabled at codegen, never
// reaches RELATIONAL_TYPES).
const NON_RELATIONAL_WIDGET_TYPES = new Set<WidgetType>([
  WidgetType.COLOR_PICKER,
  WidgetType.DIALOG_STRING_LIST,
  WidgetType.GRID_ELEMENTS_MANAGER,
  WidgetType.INLINE_STRING_LIST,
]);
const RELATIONAL_WIDGET_TYPES = Object.values(WidgetType).filter(
  (widgetType) => !NON_RELATIONAL_WIDGET_TYPES.has(widgetType),
);

function relationshipProperty(
  relationshipType: string,
  widgetType: WidgetType,
): Property {
  return {
    name: REL_FIELD_NAME,
    nullable: true,
    relationship: {
      aggregateName: 'Target',
      field: REL_FIELD_NAME,
      singularName: REL_FIELD_NAME,
      type: relationshipType,
    },
    type: PROPERTY_TYPE.RELATIONSHIP,
    widget: { property: {} as Property, type: widgetType },
  } as unknown as Property;
}

/**
 * `view-frame-tabbed.eta` is included by the detail shell exactly when
 * `hasFormTabsProperties` is true, and both it and the form component then
 * resolve their emitted set with `useFormTabs: true` — which additionally
 * requires a `widget.tab` that belongs to the aggregate's tab set. Rendering
 * the tabbed frame against a tab-less schema is a state the generator never
 * produces, so the tabbed half of this parity check uses this variant.
 */
function withTab(property: Property): Property {
  return {
    ...property,
    widget: { ...(property as { widget: object }).widget, tab: 'general' },
  } as unknown as Property;
}

function schemaWithProperty(property: Property): ModuleDefinitionSchema {
  return {
    aggregateName: 'RelMetaParityTarget',
    aggregateProperties: [property],
    boundedContextName: 'rel-meta-parity',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: TARGET_MODULE_NAME,
    moduleNames: 'targets',
  };
}

/**
 * `isFormFieldRenderable` reads only `moduleName`/`property.type`/
 * `property.widget`/`property.relationship` — none of the three templates
 * under test need i18n, gender, or a real cross-schema target beyond that.
 */
function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    isI18n: false,
    propertyType: PROPERTY_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

describe('frontend codegen — view-frame relMeta tracks the form component (T-109)', () => {
  for (const relationshipType of ['one-to-many', 'many-to-one']) {
    describe(`relationship.type: ${relationshipType}`, () => {
      for (const widgetType of RELATIONAL_WIDGET_TYPES) {
        it(`${widgetType}: shell binds "${REL_FIELD_NAME}Options" iff isFormFieldRenderable allows it`, () => {
          const property = relationshipProperty(relationshipType, widgetType);
          const schema = schemaWithProperty(property);
          const data = buildTemplateData(schema);

          const expectedDeclared = isFormFieldRenderable(TARGET_MODULE_NAME, property);
          /* grid-select-element receives the picker contract (`<rel>Data`) instead of `<rel>Options`. */
          const inputName = widgetType === WidgetType.GRID_SELECT_ELEMENT ? 'Data' : 'Options';
          const optionsInputMarker = `${REL_FIELD_NAME}${inputName} = input<`;
          const optionsBindingMarker = `[${REL_FIELD_NAME}${inputName}]=`;

          const formOut = render(TEMPLATE_FORM, data);
          expect(formOut.includes(optionsInputMarker)).to.equal(
            expectedDeclared,
            'form component drifted from isFormFieldRenderable',
          );

          const viewFrameOut = render(TEMPLATE_VIEW_FRAME, data);
          expect(viewFrameOut.includes(optionsBindingMarker)).to.equal(
            expectedDeclared,
            'view-frame binds an option the form does not declare (or omits one it does)',
          );

          const tabbedData = buildTemplateData(
            schemaWithProperty(withTab(property)),
          );

          const tabbedFormOut = render(TEMPLATE_FORM, tabbedData);
          expect(tabbedFormOut.includes(optionsInputMarker)).to.equal(
            expectedDeclared,
            'tabbed form component drifted from isFormFieldRenderable',
          );

          const viewFrameTabbedOut = render(
            TEMPLATE_VIEW_FRAME_TABBED,
            tabbedData,
          );
          expect(viewFrameTabbedOut.includes(optionsBindingMarker)).to.equal(
            expectedDeclared,
            'view-frame-tabbed binds an option the form does not declare (or omits one it does)',
          );
        });
      }
    });
  }
});
