/**
 * "Delete translation" button on the generated detail shell — frontend item 4
 * of the i18n-translations-ui follow-up, extended to embedded strategy in
 * feat/embedded-delete-translation.
 *
 * Mirrors the legacy `country` UX: while editing an EXISTING NON-base
 * translation (edit mode AND route `:langId` present AND `langId !==
 * environment.lang.base`), the detail shell shows a destructive button.
 * Both strategies share the IDENTICAL visibility gate and confirmation
 * dialog — only the CONFIRM action's transport differs:
 *
 * - `table`: deletes ONLY that language's companion row via
 *   `shell.list.deleteById(id, { 'Content-Language': langId })` (gated on
 *   `deleteById` not excluded). The plain delete-by-id mutation would remove
 *   the WHOLE aggregate if there were no companion row, so this is
 *   table-strategy-only.
 * - `embedded`: there is no companion row — deleting a translation means
 *   PRUNING the `langId` key from every `isI18n` field's per-locale map and
 *   persisting via `shell.save({ id, ...prunedMaps }, 'edit')` (an UPDATE,
 *   gated on `updateById` not excluded, never `deleteById`). The backend's
 *   atomic includeMap recompute path (update-by-id handler) derives
 *   `searchText`/`translatedLocales` from the pruned map.
 *
 * Both render-string AND compile-check per design.md D5 — a render-string
 * assertion of `'Content-Language'` would be a false green if the surrounding
 * statement (viewChild lookup, Observable subscription) didn't typecheck.
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';
import {
  formatDiagnostics,
  typecheckRenderedFrontend,
} from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_DETAIL = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`;
// getTemplatesDir() is `<root>/src/templates/codegen`; the scaffold app i18n
// files (init-only, plain json — not `.eta` codegen) live a sibling up.
const SCAFFOLD_I18N_DIR = `${TEMPLATES_DIR}/../frontend/application/public/i18n`;

function buildTemplateData(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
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

/** table strategy, i18n field `name` — deleteById NOT excluded. */
const TABLE_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'CommonCountry',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      isI18n: true,
      maxLength: 128,
      name: 'name',
      nullable: false,
      type: 'varchar',
    },
  ],
  boundedContextName: 'common',
  front: {},
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'table',
  moduleName: 'country',
  moduleNames: 'countries',
};

/** table strategy, but the module excludes the deleteById operation. */
const TABLE_SCHEMA_DELETE_EXCLUDED: ModuleDefinitionSchema = {
  ...TABLE_SCHEMA,
  excludedOperations: ['deleteById'],
};

/** embedded strategy, ONE isI18n field — updateById NOT excluded. */
const EMBEDDED_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      isI18n: true,
      maxLength: 128,
      name: 'name',
      nullable: false,
      type: 'varchar',
    },
  ],
  boundedContextName: 'iam',
  front: {},
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'label',
  moduleNames: 'labels',
};

/** embedded strategy, TWO isI18n fields — proves the prune generalizes per field. */
const EMBEDDED_TWO_FIELDS_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 512, name: 'description', nullable: true, type: 'text' },
  ],
  boundedContextName: 'iam',
  front: {},
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'label',
  moduleNames: 'labels',
};

/** embedded strategy, but the module excludes the updateById operation. */
const EMBEDDED_SCHEMA_UPDATE_EXCLUDED: ModuleDefinitionSchema = {
  ...EMBEDDED_SCHEMA,
  excludedOperations: ['updateById'],
};

/** embedded strategy with deleteById excluded (irrelevant — embedded gates on updateById, not deleteById). */
const EMBEDDED_SCHEMA_DELETE_EXCLUDED: ModuleDefinitionSchema = {
  ...EMBEDDED_SCHEMA,
  excludedOperations: ['deleteById'],
};

/** no i18n fields at all. */
const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamPermission',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  front: {},
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'permission',
  moduleNames: 'permissions',
};

const FORM_STUB = `export declare class CountryFormComponent {}`;
const DETAIL_CONFIG_STUB = `export const COUNTRY_DETAIL_CONFIG = { fields: '' as string, objectKey: 'object' as string, queryObject: {} as unknown } as const;`;
const LIST_CONFIG_STUB = `export const COUNTRY_LIST_CONFIG = { fields: '' as string, paginationKey: 'objects' as string, queryPagination: {} as unknown } as const;`;

function typecheckDetail(schema: ModuleDefinitionSchema, source: string) {
  return typecheckRenderedFrontend({
    fileName: '/features/country-detail.component.ts',
    schema,
    siblingFiles: {
      '/data-access/country.detail-config.ts': DETAIL_CONFIG_STUB,
      '/data-access/country.list-config.ts': LIST_CONFIG_STUB,
      '/features/country-form.component.ts': FORM_STUB,
    },
    source,
  });
}

const LABEL_FORM_STUB = `export declare class LabelFormComponent {}`;
const LABEL_DETAIL_CONFIG_STUB = `export const LABEL_DETAIL_CONFIG = { fields: '' as string, objectKey: 'object' as string, queryObject: {} as unknown } as const;`;
const LABEL_LIST_CONFIG_STUB = `export const LABEL_LIST_CONFIG = { fields: '' as string, paginationKey: 'objects' as string, queryPagination: {} as unknown } as const;`;

function typecheckLabelDetail(schema: ModuleDefinitionSchema, source: string) {
  return typecheckRenderedFrontend({
    fileName: '/features/label-detail.component.ts',
    schema,
    siblingFiles: {
      '/data-access/label.detail-config.ts': LABEL_DETAIL_CONFIG_STUB,
      '/data-access/label.list-config.ts': LABEL_LIST_CONFIG_STUB,
      '/features/label-form.component.ts': LABEL_FORM_STUB,
    },
    source,
  });
}

describe('frontend codegen — delete-translation button (table strategy, item 4)', () => {
  it('table-strategy i18n module: emits the button gated on edit + non-base langId, wired to shell.list.deleteById with the Content-Language header', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(TABLE_SCHEMA));

    // gate: edit mode AND disableNotI18nFields() (langId present AND !== base)
    expect(out).to.match(/mode\(\) === 'edit' && disableNotI18nFields\(\)/);
    expect(out).to.include('DeleteTranslation');
    expect(out).to.include('variant="destructive"');
    expect(out).to.include('HlmAlertDialog');
    expect(out).to.match(/viewChild\(HlmAlertDialog\)/);
    // mirrors the resolver's header shape exactly: 'Content-Language' -> iso6392
    // (non-null assertion: static-graphql-documents R1 — deleteById is
    // optional now, safe here because this whole block is itself gated on
    // `deleteById` not excluded, see hasDeleteTranslationTable above)
    expect(out).to.match(
      /this\.shell\.list\.deleteById!\(\s*id,\s*\{\s*'Content-Language':\s*langId\s*\}\s*\)/s,
    );

    // the confirmation dialog shows the human-readable language NAME, resolved
    // from the catalog by iso6392 — NOT the raw iso6392 code ("eng")
    expect(out).to.match(
      /langService\.panel\(\)\.find\(\(lang\) => lang\.iso6392 === .+?\)\?\.name/,
    );
    expect(out).to.match(
      /t\('DeleteConfirmation', \{ name: deleteTranslationLangName\(\) \}\)/,
    );

    const diagnostics = typecheckDetail(TABLE_SCHEMA, out);
    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('table-strategy module with deleteById excluded: does NOT emit the button', () => {
    const out = render(
      TEMPLATE_DETAIL,
      buildTemplateData(TABLE_SCHEMA_DELETE_EXCLUDED),
    );

    expect(out).to.not.include('DeleteTranslation');
    expect(out).to.not.include('HlmAlertDialog');

    const diagnostics = typecheckDetail(TABLE_SCHEMA_DELETE_EXCLUDED, out);
    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('embedded i18n module: emits the SAME button/dialog gate (edit + non-base langId)', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(EMBEDDED_SCHEMA));

    expect(out).to.match(/mode\(\) === 'edit' && disableNotI18nFields\(\)/);
    expect(out).to.include('DeleteTranslation');
    expect(out).to.include('variant="destructive"');
    expect(out).to.include('HlmAlertDialog');
    expect(out).to.match(/viewChild\(HlmAlertDialog\)/);
    expect(out).to.match(
      /langService\.panel\(\)\.find\(\(lang\) => lang\.iso6392 === .+?\)\?\.name/,
    );
    expect(out).to.match(
      /t\('DeleteConfirmation', \{ name: deleteTranslationLangName\(\) \}\)/,
    );

    const diagnostics = typecheckLabelDetail(EMBEDDED_SCHEMA, out);
    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('embedded i18n module: confirm prunes the langId key from the map and saves via UPDATE (no deleteById, no Content-Language)', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(EMBEDDED_SCHEMA));

    expect(out).to.include(
      'const nameI18n = { ...((this.shell.initial()?.nameI18n ?? {}) as Record<string, string>) };',
    );
    expect(out).to.include('delete nameI18n[langId];');
    expect(out).to.include(
      "await this.shell.save({ id, nameI18n } as unknown as IamLabel, 'edit');",
    );
    // Never the table-strategy transport.
    expect(out).to.not.include('shell.list.deleteById');
    expect(out).to.not.include("'Content-Language':");
    expect(out).to.not.include('lastValueFrom');

    const diagnostics = typecheckLabelDetail(EMBEDDED_SCHEMA, out);
    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('embedded i18n module, TWO isI18n fields: prunes the langId key from EVERY field’s map', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(EMBEDDED_TWO_FIELDS_SCHEMA));

    expect(out).to.include(
      'const nameI18n = { ...((this.shell.initial()?.nameI18n ?? {}) as Record<string, string>) };',
    );
    expect(out).to.include('delete nameI18n[langId];');
    expect(out).to.include(
      'const descriptionI18n = { ...((this.shell.initial()?.descriptionI18n ?? {}) as Record<string, string>) };',
    );
    expect(out).to.include('delete descriptionI18n[langId];');
    expect(out).to.include(
      "await this.shell.save({ id, nameI18n, descriptionI18n } as unknown as IamLabel, 'edit');",
    );

    const diagnostics = typecheckLabelDetail(EMBEDDED_TWO_FIELDS_SCHEMA, out);
    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('embedded module with updateById excluded: does NOT emit the button (no transport to delete a translation)', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(EMBEDDED_SCHEMA_UPDATE_EXCLUDED));

    expect(out).to.not.include('DeleteTranslation');
    expect(out).to.not.include('HlmAlertDialog');
    expect(out).to.not.include('deleteTranslationDialog');

    const diagnostics = typecheckLabelDetail(EMBEDDED_SCHEMA_UPDATE_EXCLUDED, out);
    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('embedded module with deleteById excluded (irrelevant operation): STILL emits the button — embedded never gates on deleteById', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(EMBEDDED_SCHEMA_DELETE_EXCLUDED));

    expect(out).to.include('DeleteTranslation');
    expect(out).to.include(
      "await this.shell.save({ id, nameI18n } as unknown as IamLabel, 'edit');",
    );
  });

  it('non-i18n module: unaffected (no-regression)', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(PLAIN_SCHEMA));

    expect(out).to.not.include('DeleteTranslation');
    expect(out).to.not.include('HlmAlertDialog');
  });

  // The button + dialog reference the `DeleteTranslation` i18n key in 4 places
  // (both toolbar buttons, dialog title, dialog action). Unlike per-module keys
  // (seeded by the codegen into `<bc>/<lang>.json`), generic action labels
  // (`Delete`, `Cancel`, `DeleteConfirmation`) live in the ROOT scaffold i18n
  // files — so `DeleteTranslation` MUST be seeded there too, or it renders as
  // the raw key at runtime. Asserting the SEED (not just the template literal)
  // closes the false-green the template-only assertions above left open.
  it('seeds the DeleteTranslation key in the scaffold en.json', () => {
    const en = JSON.parse(
      readFileSync(`${SCAFFOLD_I18N_DIR}/en.json`, 'utf8'),
    ) as Record<string, unknown>;
    expect(
      en.DeleteTranslation,
      'DeleteTranslation missing from en.json',
    ).to.equal('Delete translation');
  });

  it('seeds the DeleteTranslation key in the scaffold es.json', () => {
    const es = JSON.parse(
      readFileSync(`${SCAFFOLD_I18N_DIR}/es.json`, 'utf8'),
    ) as Record<string, unknown>;
    expect(
      es.DeleteTranslation,
      'DeleteTranslation missing from es.json',
    ).to.equal('Borrar traducción');
  });
});
