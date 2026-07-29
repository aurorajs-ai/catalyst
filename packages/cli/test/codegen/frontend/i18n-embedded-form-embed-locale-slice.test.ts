/**
 * Adversarial review finding 2 (CRITICAL, fix/i18n-embedded-form): the dialog
 * path (`__module_name__-form-embed.component.ts.eta`, used for
 * `front.detailMode: 'dialog'` embed-child forms) still built its Signal
 * Forms model off the raw scalar for embedded `isI18n` fields — the EXACT
 * same bug fixed on the main form template
 * (`i18n-embedded-form-locale-slice.test.ts`), left unpatched here. This
 * mirrors that fix onto the embed variant: `editLang` input, per-field
 * `<name>Map` slice in the `linkedSignal` initializer, and a merge-on-submit
 * that ALSO threads the parent FK (`this.parentValue()`) the embed variant
 * always injects.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_FORM_EMBED = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta`;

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

const PARENT_FK_PROPERTY = {
  name: 'parentId',
  nullable: false,
  relationship: {
    aggregateName: 'IamRole',
    field: 'parent',
    modulePath: 'iam/role',
    type: 'many-to-one',
  },
  type: 'id',
} as never;

/** embedded (default strategy) form-embed with a required parent FK + one isI18n field. */
const EMBED_I18N_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabelEmbed',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    PARENT_FK_PROPERTY,
    { isI18n: true, maxLength: 128, name: 'label', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  front: { embedSupport: true } as ModuleDefinitionSchema['front'],
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label-embed',
  moduleNames: 'label-embeds',
};

/** same shape, table strategy — no-regression guard. */
const EMBED_TABLE_SCHEMA: ModuleDefinitionSchema = {
  ...EMBED_I18N_SCHEMA,
  aggregateName: 'CommonCountryEmbed',
  boundedContextName: 'common',
  i18nStrategy: 'table',
  moduleName: 'country-embed',
  moduleNames: 'country-embeds',
};

describe('frontend codegen — embedded i18n form-embed locale slicing (dialog path, review finding 2)', () => {
  describe('embedded strategy', () => {
    it('emits the editLang input defaulting to environment.lang.base', () => {
      const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(EMBED_I18N_SCHEMA));

      expect(out).to.include("import { environment } from 'environments/environment';");
      expect(out).to.include('readonly editLang = input<string>(environment.lang.base);');
    });

    it('initializes the scalar control by slicing the map at editLang(), never reading the raw scalar off the aggregate', () => {
      const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(EMBED_I18N_SCHEMA));

      expect(out).to.include(
        "const labelMap = (init?.labelI18n ?? {}) as Record<string, string>;",
      );
      expect(out).to.include(
        "label: labelMap[this.editLang()] ?? labelMap[environment.lang.base] ?? '',",
      );
      expect(out).to.not.match(/init\?\.label(?!I18n)/);
    });

    it('merges the edited slice back into a copy of the full map on submit AND still threads the parent FK', () => {
      const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(EMBED_I18N_SCHEMA));

      expect(out).to.include('const { label, ...rest } = this.model();');
      expect(out).to.include(
        "const labelI18n = { ...((this.initial()?.labelI18n ?? {}) as Record<string, string>) };",
      );
      expect(out).to.include('if (label.trim()) {');
      expect(out).to.include('labelI18n[this.editLang()] = label;');
      expect(out).to.include('delete labelI18n[this.editLang()];');
      expect(out).to.include(
        'const payload = { ...rest, labelI18n, parentId: this.parentValue() } as unknown as IamLabelEmbed;',
      );
      expect(out).to.include('this.save.emit(payload);');
      // The bug this locks against: the payload must never carry the raw
      // scalar key alongside the map.
      expect(out).to.not.include(
        'const payload = { ...this.model(), parentId: this.parentValue() } as unknown as IamLabelEmbed;',
      );
    });

    it('typechecks against the FAITHFUL contract (aggregate exposes labelI18n, not label)', () => {
      const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(EMBED_I18N_SCHEMA));

      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/label-embed-form-embed.component.ts',
        schema: EMBED_I18N_SCHEMA,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('table strategy (no-regression)', () => {
    it('does NOT slice/merge the map — the scalar IS the contract, resolved server-side', () => {
      const out = render(TEMPLATE_FORM_EMBED, buildTemplateData(EMBED_TABLE_SCHEMA));

      expect(out).to.not.include('editLang');
      expect(out).to.not.include('labelMap');
      expect(out).to.not.include('labelI18n');
      expect(out).to.not.include("import { environment } from 'environments/environment';");
      expect(out).to.include("label: init?.label ?? '',");
      expect(out).to.include(
        'const payload = { ...this.model(), parentId: this.parentValue() } as unknown as CommonCountryEmbed;',
      );
    });
  });
});
