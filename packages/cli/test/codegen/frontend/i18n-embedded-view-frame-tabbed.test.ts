/**
 * Adversarial review finding 4 (fix/i18n-embedded-form): the `[editLang]`
 * binding added to `view-frame.eta` had zero coverage for the TABBED variant
 * (`view-frame-tabbed.eta`, picked instead of `view-frame.eta` whenever any
 * form field declares `widget.tab` — see SPEC-12 / the detail template's
 * `hasFormTabs` gate). Both partials duplicate the toolbar/form-tag markup by
 * design (see the "parked-refactor" comment in both files), so a fix applied
 * to one is NOT guaranteed to reach the other without an explicit test.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_DETAIL = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

/** embedded (default strategy), tabbed form (widget.tab on both fields). */
const TABBED_EMBEDDED_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      isI18n: true,
      maxLength: 128,
      name: 'label',
      nullable: false,
      type: 'varchar',
      widget: { tab: 'general', type: 'input' } as never,
    },
    {
      maxLength: 64,
      name: 'code',
      nullable: true,
      type: 'varchar',
      widget: { tab: 'extra', type: 'input' } as never,
    },
  ],
  boundedContextName: 'iam',
  front: {},
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label',
  moduleNames: 'labels',
};

/** same shape, table strategy — no-regression guard (no editLang anywhere). */
const TABBED_TABLE_SCHEMA: ModuleDefinitionSchema = {
  ...TABBED_EMBEDDED_SCHEMA,
  aggregateName: 'CommonCountry',
  boundedContextName: 'common',
  i18nStrategy: 'table',
  moduleName: 'country',
  moduleNames: 'countries',
};

const FORM_STUB = `export declare class LabelFormComponent {}`;
const DETAIL_CONFIG_STUB = `export const LABEL_DETAIL_CONFIG = { fields: '' as string, objectKey: 'object' as string, queryObject: {} as unknown } as const;`;
const LIST_CONFIG_STUB = `export const LABEL_LIST_CONFIG = { fields: '' as string, paginationKey: 'objects' as string, queryPagination: {} as unknown } as const;`;

describe('frontend codegen — [editLang] binding on the TABBED detail frame (review finding 4)', () => {
  it('embedded + tabbed: picks view-frame-tabbed.eta AND forwards [editLang] to the form', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(TABBED_EMBEDDED_SCHEMA));

    // Confirms the TABBED partial was actually picked (its distinctive marker),
    // not view-frame.eta — this is the exact scenario finding 4 flagged as
    // having zero coverage.
    expect(out).to.include('<!-- Tabbed -->');
    expect(out).to.include('[editLang]="editLang()"');
    expect(out).to.include(
      'protected readonly editLang = computed<string>(() => this.translationLangIso6392() ?? environment.lang.base);',
    );
    // view-frame-tabbed.eta duplicates the [transportMode] binding that
    // view-frame.eta carries (see i18n-detail-lang-guide.test.ts) — asserted
    // here too since the two partials are NOT DRY by design (see the
    // "parked-refactor" comment in both files) and nothing previously
    // guarded either emission site (round 3 finding).
    expect(out).to.include('[transportMode]="effectiveMode()"');

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/features/label-detail.component.ts',
      schema: TABBED_EMBEDDED_SCHEMA,
      siblingFiles: {
        '/data-access/label.detail-config.ts': DETAIL_CONFIG_STUB,
        '/data-access/label.list-config.ts': LIST_CONFIG_STUB,
        '/features/label-form.component.ts': FORM_STUB,
      },
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('table strategy + tabbed: picks view-frame-tabbed.eta but does NOT forward [editLang] (no-regression)', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(TABBED_TABLE_SCHEMA));

    expect(out).to.include('<!-- Tabbed -->');
    expect(out).to.not.include('editLang');

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/features/country-detail.component.ts',
      schema: TABBED_TABLE_SCHEMA,
      siblingFiles: {
        '/data-access/country.detail-config.ts': DETAIL_CONFIG_STUB.replaceAll('LABEL', 'COUNTRY'),
        '/data-access/country.list-config.ts': LIST_CONFIG_STUB.replaceAll('LABEL', 'COUNTRY'),
        '/features/country-form.component.ts': `export declare class CountryFormComponent {}`,
      },
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });
});
