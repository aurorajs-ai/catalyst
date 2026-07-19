/**
 * Live-bug fix (E2E browser test against a real consumer, aurora-catalyst
 * tools/custom-field-group, 2026-07-19): `<mod>.columns.ts.eta` emitted
 * `accessorKey: '<scalar>'` for `isI18n` properties under `i18nStrategy:
 * 'embedded'` — the scalar does not exist on the read type (the GraphQL
 * contract exposes only the map key, e.g. `labelI18n`), so the cell rendered
 * empty AND `searchable`/`filterable`/`sortable` produced a `where`/`order`
 * against a non-existent backend column.
 *
 * Fix: for an embedded `isI18n` property emit an `accessorFn` that resolves
 * the display value from the per-locale map (active UI lang -> base lang ->
 * first translated locale), with `id` pointed at `<base>I18nSearchText` — the
 * REAL backend column `search`/`filter`/`sort` resolve to server-side (the
 * derived search-text column the update handler recomputes verbatim from the
 * map). Verified live: display, general search, column filter, and header
 * sort all work against `labelI18nSearchText`.
 *
 * Table strategy (the scalar column IS the read-path contract, resolved
 * server-side via Content-Language) and non-i18n columns are unaffected —
 * locked byte-identical here.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { PROPERTY_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_COLUMNS = `${TEMPLATES_DIR}/frontend/module/__module_name__/__module_name__.columns.ts.eta`;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    schema,
  };
}

/** embedded (default strategy), ONE isI18n field + one plain scalar. */
const EMBEDDED_ONE_FIELD_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'ToolsCustomFieldGroup',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 128, name: 'label', nullable: false, type: 'varchar' },
    { name: 'sort', nullable: true, type: 'int' },
  ],
  boundedContextName: 'tools',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'custom-field-group',
  moduleNames: 'custom-field-groups',
};

/** embedded, TWO isI18n fields — proves the resolver naming/logic generalizes per field. */
const EMBEDDED_TWO_FIELDS_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'ToolsCustomFieldGroup',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 128, name: 'label', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 512, name: 'description', nullable: true, type: 'text' },
  ],
  boundedContextName: 'tools',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'custom-field-group',
  moduleNames: 'custom-field-groups',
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

describe('frontend codegen — embedded i18n columns (live-bug fix, custom-field-group E2E)', () => {
  describe('embedded, one isI18n field', () => {
    it('emits an accessorFn resolving the map, id pointed at the search-text column, and the resolver helper', () => {
      const out = render(TEMPLATE_COLUMNS, buildTemplateData(EMBEDDED_ONE_FIELD_SCHEMA));

      expect(out).to.include("import { environment } from 'environments/environment';");
      expect(out).to.include('accessorFn: (row) => resolveLabel(row),');
      expect(out).to.include("id: 'labelI18nSearchText',");
      // The bug this locks against: no dead scalar accessorKey for the i18n field.
      expect(out).to.not.include("accessorKey: 'label'");

      expect(out).to.include(
        'const resolveLabel = (row: ToolsCustomFieldGroup): string => {',
      );
      expect(out).to.include(
        'const labelMap = (row.labelI18n ?? {}) as Record<string, string>;',
      );
      expect(out).to.include(
        "const activeLang = translator?.getActiveLang() ?? environment.lang.base;",
      );
      expect(out).to.include('const fallbackLocale = row.translatedLocales?.[0];');
      expect(out).to.include(
        "labelMap[activeLang] ?? labelMap[environment.lang.base] ?? (fallbackLocale ? labelMap[fallbackLocale] : undefined) ?? '';",
      );
    });

    it('the plain scalar column (code) and non-i18n int column (sort) are unaffected', () => {
      const out = render(TEMPLATE_COLUMNS, buildTemplateData(EMBEDDED_ONE_FIELD_SCHEMA));

      expect(out).to.include("accessorKey: 'code',");
      expect(out).to.include("accessorKey: 'sort',");
    });

    it('typechecks against the FAITHFUL contract (aggregate exposes labelI18n + translatedLocales, not label)', () => {
      const out = render(TEMPLATE_COLUMNS, buildTemplateData(EMBEDDED_ONE_FIELD_SCHEMA));

      const diagnostics = typecheckRenderedFrontend({
        fileName: '/custom-field-group.columns.ts',
        schema: EMBEDDED_ONE_FIELD_SCHEMA,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('embedded, two isI18n fields (label + description)', () => {
    it('emits an independent resolver + column per field', () => {
      const out = render(TEMPLATE_COLUMNS, buildTemplateData(EMBEDDED_TWO_FIELDS_SCHEMA));

      expect(out).to.include('const resolveLabel = (row: ToolsCustomFieldGroup): string => {');
      expect(out).to.include('const resolveDescription = (row: ToolsCustomFieldGroup): string => {');
      expect(out).to.include('accessorFn: (row) => resolveLabel(row),');
      expect(out).to.include("id: 'labelI18nSearchText',");
      expect(out).to.include('accessorFn: (row) => resolveDescription(row),');
      expect(out).to.include("id: 'descriptionI18nSearchText',");
    });

    it('typechecks with both fields resolved independently', () => {
      const out = render(TEMPLATE_COLUMNS, buildTemplateData(EMBEDDED_TWO_FIELDS_SCHEMA));

      const diagnostics = typecheckRenderedFrontend({
        fileName: '/custom-field-group.columns.ts',
        schema: EMBEDDED_TWO_FIELDS_SCHEMA,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('table strategy (no-regression)', () => {
    it('emits the plain scalar column — the scalar IS the contract, resolved server-side', () => {
      const out = render(TEMPLATE_COLUMNS, buildTemplateData(TABLE_SCHEMA));

      expect(out).to.not.include('resolveLabel');
      expect(out).to.not.include('labelI18nSearchText');
      expect(out).to.not.include("import { environment } from 'environments/environment';");
      expect(out).to.include("accessorKey: 'label',");
      expect(out).to.include("id: 'label',");
    });
  });

  describe('non-i18n module (no-regression)', () => {
    it('emits the plain scalar column, no resolver machinery', () => {
      const out = render(TEMPLATE_COLUMNS, buildTemplateData(PLAIN_SCHEMA));

      expect(out).to.not.include('resolve');
      expect(out).to.not.include("import { environment } from 'environments/environment';");
      expect(out).to.include("accessorKey: 'name',");
    });
  });
});
