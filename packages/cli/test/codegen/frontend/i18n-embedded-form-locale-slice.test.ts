/**
 * Bug fix (verified in a real consumer project, branch fix/i18n-embedded-form):
 * for `i18nStrategy: 'embedded'` modules with at least one `isI18n: true`
 * property, the emitted `<mod>-form.component.ts` did NOT typecheck against
 * the GraphQL contract the CLI itself emits.
 *
 * The GraphQL SDL (and therefore graphql-codegen's generated aggregate type)
 * exposes ONLY the per-locale map key derived by
 * `buildI18nEmbeddedColumns(prop.name).i18nName` (e.g. `labelI18n: JSON`) for
 * an embedded `isI18n` property — NEVER the raw scalar (`label`). The form
 * template, however, built its Signal Forms model straight off
 * `toCamelCase(getPropertyName(property))` for every field, so the emitted
 * model read `init?.label` (TS2339 — the property does not exist on the
 * aggregate type) and `submit()` emitted a payload with a `label` key the
 * GraphQL create/update input rejects.
 *
 * Fix: the form keeps the SCALAR control name as the editable field (e.g.
 * `label: string`), but its initial value is sliced from the full per-locale
 * map at `editLang()` (a new input, defaulting to `environment.lang.base`),
 * and `submit()` merges the edited slice back into a COPY of the original
 * map — removing the locale key entirely when the edited value is emptied,
 * so the server-recomputed `translatedLocales` stays truthful.
 *
 * TABLE strategy is untouched by this fix (its contract already exposes the
 * scalar directly, resolved server-side via Content-Language + a companion-row
 * LEFT JOIN) — locked here as a byte-identical no-regression guard, alongside
 * the non-i18n case.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_FORM = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`;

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

/** embedded (default strategy), ONE isI18n field. */
const EMBEDDED_ONE_FIELD_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 128, name: 'label', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label',
  moduleNames: 'labels',
};

/** embedded, TWO isI18n fields — proves the fix generalizes per-field. */
const EMBEDDED_TWO_FIELDS_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 128, name: 'label', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 512, name: 'description', nullable: true, type: 'text' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label',
  moduleNames: 'labels',
};

/**
 * embedded, ONE isI18n field of a NON-STRING type (int — schema-legal: isI18n
 * has no type restriction; `getControlValueType('int')` -> `number | null`,
 * so the `.trim()` merge branch does not apply and must NOT be emitted).
 * Locks the else branch (review finding 5).
 */
const EMBEDDED_NON_STRING_FIELD_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, name: 'score', nullable: true, type: 'int' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label',
  moduleNames: 'labels',
};

/** same shape as EMBEDDED_ONE_FIELD_SCHEMA, but table strategy — no-regression guard. */
const TABLE_SCHEMA: ModuleDefinitionSchema = {
  ...EMBEDDED_ONE_FIELD_SCHEMA,
  aggregateName: 'CommonCountry',
  boundedContextName: 'common',
  i18nStrategy: 'table',
  moduleName: 'country',
  moduleNames: 'countries',
};

const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamPermission',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'permission',
  moduleNames: 'permissions',
};

describe('frontend codegen — embedded i18n form locale slicing (fix/i18n-embedded-form)', () => {
  describe('embedded, one isI18n field', () => {
    it('emits the editLang input defaulting to environment.lang.base', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(EMBEDDED_ONE_FIELD_SCHEMA));

      expect(out).to.include("import { environment } from 'environments/environment';");
      expect(out).to.include('readonly editLang = input<string>(environment.lang.base);');
    });

    it('initializes the scalar control by slicing the map at editLang(), never reading the raw scalar off the aggregate', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(EMBEDDED_ONE_FIELD_SCHEMA));

      expect(out).to.include(
        "const labelMap = (init?.labelI18n ?? {}) as Record<string, string>;",
      );
      expect(out).to.include(
        "label: labelMap[this.editLang()] ?? labelMap[environment.lang.base] ?? '',",
      );
      // The bug this locks against: the model must NEVER read `init?.label`
      // (that key does not exist on the emitted GraphQL contract).
      expect(out).to.not.match(/init\?\.label(?!I18n)/);
    });

    it('merges the edited slice back into a copy of the full map on submit, removing the locale when emptied', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(EMBEDDED_ONE_FIELD_SCHEMA));

      expect(out).to.include('const { label, ...rest } = this.model();');
      expect(out).to.include(
        "const labelI18n = { ...((this.initial()?.labelI18n ?? {}) as Record<string, string>) };",
      );
      expect(out).to.include('if (label.trim()) {');
      expect(out).to.include('labelI18n[this.editLang()] = label;');
      expect(out).to.include('delete labelI18n[this.editLang()];');
      expect(out).to.include(
        'this.save.emit({ ...rest, labelI18n } as unknown as IamLabel);',
      );
      // The bug this locks against: the payload must never carry the raw
      // scalar key alongside the map (the GraphQL input rejects it).
      expect(out).to.not.include('this.save.emit(this.model() as unknown as IamLabel);');
    });

    it('typechecks against the FAITHFUL contract (aggregate exposes labelI18n, not label)', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(EMBEDDED_ONE_FIELD_SCHEMA));

      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/label-form.component.ts',
        schema: EMBEDDED_ONE_FIELD_SCHEMA,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('embedded, two isI18n fields (label + description)', () => {
    it('slices and merges each field independently', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(EMBEDDED_TWO_FIELDS_SCHEMA));

      expect(out).to.include(
        "const labelMap = (init?.labelI18n ?? {}) as Record<string, string>;",
      );
      expect(out).to.include(
        "const descriptionMap = (init?.descriptionI18n ?? {}) as Record<string, string>;",
      );
      expect(out).to.include(
        "label: labelMap[this.editLang()] ?? labelMap[environment.lang.base] ?? '',",
      );
      expect(out).to.include(
        "description: descriptionMap[this.editLang()] ?? descriptionMap[environment.lang.base] ?? '',",
      );

      expect(out).to.include(
        'const { label, description, ...rest } = this.model();',
      );
      expect(out).to.include('labelI18n[this.editLang()] = label;');
      expect(out).to.include('descriptionI18n[this.editLang()] = description;');
      expect(out).to.include(
        'this.save.emit({ ...rest, labelI18n, descriptionI18n } as unknown as IamLabel);',
      );
    });

    it('typechecks with both fields sliced/merged', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(EMBEDDED_TWO_FIELDS_SCHEMA));

      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/label-form.component.ts',
        schema: EMBEDDED_TWO_FIELDS_SCHEMA,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  /* Review finding 5: the merge branch for a NON-STRING isI18n field
     (`f.valueType !== 'string'`) had zero coverage — every existing fixture
     used varchar/text. `.trim()` does not apply to `number | null`, so the
     template must take the `!= null` branch instead. Semantics stay exactly
     as designed: an emptied (null) value deletes the locale key, same as the
     string branch — accepted as-is per review finding 8. */
  describe('embedded, non-string isI18n field (int — review finding 5)', () => {
    it('slices the map with the non-string value type', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(EMBEDDED_NON_STRING_FIELD_SCHEMA));

      expect(out).to.include(
        'const scoreMap = (init?.scoreI18n ?? {}) as Record<string, number | null>;',
      );
      expect(out).to.include(
        'score: scoreMap[this.editLang()] ?? scoreMap[environment.lang.base] ?? null,',
      );
    });

    it('merges via the != null branch (NOT .trim()) and deletes the key when null', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(EMBEDDED_NON_STRING_FIELD_SCHEMA));

      expect(out).to.include('const { score, ...rest } = this.model();');
      expect(out).to.include(
        'const scoreI18n = { ...((this.initial()?.scoreI18n ?? {}) as Record<string, number | null>) };',
      );
      expect(out).to.include('if (score !== null && score !== undefined) {');
      expect(out).to.include('scoreI18n[this.editLang()] = score;');
      expect(out).to.include('delete scoreI18n[this.editLang()];');
      // Never the string-only branch.
      expect(out).to.not.include('score.trim()');
      expect(out).to.include(
        'this.save.emit({ ...rest, scoreI18n } as unknown as IamLabel);',
      );
    });

    it('typechecks', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(EMBEDDED_NON_STRING_FIELD_SCHEMA));

      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/label-form.component.ts',
        schema: EMBEDDED_NON_STRING_FIELD_SCHEMA,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('table strategy (no-regression)', () => {
    it('does NOT slice/merge the map — the scalar IS the contract, resolved server-side', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(TABLE_SCHEMA));

      expect(out).to.not.include('editLang');
      expect(out).to.not.include('labelMap');
      expect(out).to.not.include('labelI18n');
      expect(out).to.not.include("import { environment } from 'environments/environment';");
      expect(out).to.include("label: init?.label ?? '',");
      expect(out).to.include('this.save.emit(this.model() as unknown as CommonCountry);');
    });
  });

  describe('non-i18n module (no-regression)', () => {
    it('emits none of the embedded i18n machinery', () => {
      const out = render(TEMPLATE_FORM, buildTemplateData(PLAIN_SCHEMA));

      expect(out).to.not.include('editLang');
      expect(out).to.not.include('Map =');
      expect(out).to.not.include("import { environment } from 'environments/environment';");
      expect(out).to.include('this.save.emit(this.model() as unknown as IamPermission);');
    });
  });
});
