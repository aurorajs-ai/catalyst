/**
 * SPEC (resolve-i18n-relation-display-columns): the three relation branches
 * of `<mod>.columns.ts.eta` (FK many-to-one/BelongsTo, HasOne, many-to-many)
 * resolve the target aggregate's display-field via
 * `it.crossSchema.getTargetDisplayFieldInfo(modulePath)` and branch on
 * `.isEmbeddedI18n` — mirroring the fix already applied to the module's OWN
 * `isI18n` columns (see `i18n-embedded-columns.test.ts`). Before this change
 * the three relation branches always emitted the scalar accessor
 * (`row.<rel>?.<field>`) and a dot-path `id: '<rel>.<field>'`, which is
 * BROKEN for a target whose display-field is an embedded-i18n property: the
 * GraphQL read type never exposes the bare scalar (only `<field>I18n`), and
 * `<rel>.<field>` is not a real backend column to search/filter/sort
 * against.
 *
 * Fixture `iam/widget-with-i18n-relations` mirrors every shape: FK
 * many-to-one `section` (embedded-i18n target), FK many-to-one `sectionTable`
 * (table-strategy target — control negative, must stay byte-identical),
 * HasOne nav `sectionDetail`/`sectionTableDetail` (embedded/table-strategy
 * counterparts of the FK pair), and many-to-many `sections` (embedded-i18n
 * target, same aggregate as `section`).
 *
 * Code-review findings folded in (2026-07-24):
 *  - Finding 1: the up-front `relationTargetInfoByName` lookup must load the
 *    target schema ONLY for relation properties whose branch actually emits
 *    a column — a HasOne nav carrying its own widget must trigger ZERO
 *    schema loads (previously it always did, and could abort `catalyst
 *    generate` if the widget's modulePath pointed at a not-yet-scaffolded
 *    module).
 *  - Finding 2: `get<Xxx>EmbedColumns`'s filter id must match whatever the FK
 *    column ACTUALLY emits (searchTextName for an embedded-i18n target), not
 *    a hardcoded `.name`.
 *  - Finding 3: HasOne nav to an embedded-i18n target had zero coverage.
 *  - Finding 4: the m2m embedded branch's `resolveI18nValue` call was
 *    missing the `as Record<string, string> | undefined` cast the own-column
 *    and FK/HasOne branches all carry.
 *  - Finding 8: the helper's `activeLang` parameter is now `string |
 *    undefined` (the helper handles the base-lang fallback internally), so
 *    call sites emit only `translator?.getActiveLang()` — no more
 *    `?? environment.lang.base` at the call site, and no more `environment`
 *    import in this template at all.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import { PROPERTY_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
const TEMPLATES_DIR = getTemplatesDir();

const TEMPLATE_COLUMNS = `${TEMPLATES_DIR}/frontend/module/__module_name__/__module_name__.columns.ts.eta`;

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    schema,
  };
}

// Strips the values that legitimately differ between two rendered relation column blocks
// (relation name, field name, PascalCase label) so the remaining KEY/FLAG shape — same keys,
// same order, same capability flags — can be compared directly.
function shapeOf(block: string): string {
  return block
    .replaceAll('sectionTable', '<REL>')
    .replaceAll(/\blabel\b/g, '<FIELD>')
    .replaceAll(/\btag\b/g, '<REL>')
    .replaceAll(/\bname\b/g, '<FIELD>')
    .replaceAll('SectionTable', '<PASCAL>')
    .replaceAll('Tag', '<PASCAL>');
}

describe('frontend codegen — relation columns to an embedded-i18n target', () => {
  describe('display resolution across FK/HasOne/m2m branches', () => {
    const schema = withFixturesCwd(() => loadSchema('iam', 'widget-with-i18n-relations'));

    it('FK many-to-one to an EMBEDDED-i18n target resolves via resolveI18nValue and points id at the search-text column', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

      expect(out).to.include(
        "accessorFn: (row) => resolveI18nValue(row.section?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.section?.translatedLocales),",
      );
      expect(out).to.include("id: 'section.labelI18nSearchText',");
      expect(out).to.include("relation: { association: 'section' },");
      // FK/HasOne keep sortable: true, now consistently over the search-text column.
      const sectionBlockMatch = out.match(/accessorFn: \(row\) => resolveI18nValue\(row\.section\?\.labelI18n[\s\S]*?\n {4}\},/);
      expect(sectionBlockMatch, 'section column block must be present').to.not.equal(null);
      expect(sectionBlockMatch![0]).to.include('sortable: true,');
    });

    // design D10 (i18n-table-search-and-sort): the display-only branch is removed. `sectionTable`'s
    // display field (`label`) is `isI18n` under `i18nStrategy: table`, but the backend now
    // searches/sorts/filters it through the relation like any other text column — the accessor/id
    // stay the plain scalar shape, and the column is emitted EXACTLY like a relation column over a
    // plain text target: sortable, searchable, filterable, no explicit `header`, no reason comment.
    it('FK many-to-one to a TABLE-strategy target is sortable/searchable/filterable, no explicit header, no reason comment', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

      expect(out).to.include("accessorFn: (row) => row.sectionTable?.label ?? '',");
      expect(out).to.include("id: 'sectionTable.label',");
      expect(out).to.not.include('sectionTable?.labelI18n');
      expect(out).to.not.include('sectionTable.labelI18nSearchText');

      const sectionTableBlockMatch = out.match(/accessorFn: \(row\) => row\.sectionTable\?\.label[\s\S]*?\n {4}\},/);
      expect(sectionTableBlockMatch, 'sectionTable column block must be present').to.not.equal(null);
      expect(sectionTableBlockMatch![0]).to.match(/^\s*sortable: true,$/m);
      expect(sectionTableBlockMatch![0]).to.match(/^\s*searchable: true,$/m);
      expect(sectionTableBlockMatch![0]).to.match(/^\s*filterable: true,$/m);
      expect(sectionTableBlockMatch![0]).to.include('exportable: true,');
      expect(sectionTableBlockMatch![0]).to.not.include('translated server-side');
      expect(sectionTableBlockMatch![0]).to.not.match(/^\s*header:/m);
    });

    // The FK branch over a table-i18n display field must render BYTE-IDENTICAL (modulo the
    // substituted relation/field names) to the same branch over a plain text target — the same
    // template code path, no distinct case for table-i18n any more.
    it('FK many-to-one to a TABLE-strategy target renders the SAME shape as the same branch over a plain text target', () => {
      const comparisonSchema: ModuleDefinitionSchema = {
        aggregateName: 'IamI18nTableColumnCompare',
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          {
            name: 'sectionTableId',
            nullable: true,
            relationship: {
              aggregateName: 'IamSectionTable',
              avoidConstraint: false,
              field: 'sectionTable',
              modulePath: 'iam/section-table',
              type: 'many-to-one',
            },
            type: 'id',
          },
          {
            name: 'tagId',
            nullable: true,
            relationship: {
              aggregateName: 'IamTag',
              avoidConstraint: false,
              field: 'tag',
              modulePath: 'iam/tag',
              type: 'many-to-one',
            },
            type: 'id',
          },
        ],
        boundedContextName: 'iam',
        hasAuditing: false,
        hasOAuth: false,
        hasTenant: false,
        moduleName: 'i18n-table-column-compare',
        moduleNames: 'i18n-table-column-compares',
      };

      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(comparisonSchema)));

      const tableI18nBlock = out.match(/accessorFn: \(row\) => row\.sectionTable\?\.label[\s\S]*?\n {4}\},/);
      const plainTextBlock = out.match(/accessorFn: \(row\) => row\.tag\?\.name[\s\S]*?\n {4}\},/);
      expect(tableI18nBlock, 'sectionTable column block must be present').to.not.equal(null);
      expect(plainTextBlock, 'tag column block must be present').to.not.equal(null);

      expect(shapeOf(tableI18nBlock![0])).to.equal(shapeOf(plainTextBlock![0]));
    });

    it('HasOne nav to an EMBEDDED-i18n target resolves via resolveI18nValue and points id at the search-text column (finding 3)', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

      expect(out).to.include(
        "accessorFn: (row) => resolveI18nValue(row.sectionDetail?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.sectionDetail?.translatedLocales),",
      );
      expect(out).to.include("id: 'sectionDetail.labelI18nSearchText',");
      expect(out).to.include("relation: { association: 'sectionDetail' },");
      const blockMatch = out.match(/accessorFn: \(row\) => resolveI18nValue\(row\.sectionDetail\?\.labelI18n[\s\S]*?\n {4}\},/);
      expect(blockMatch, 'sectionDetail column block must be present').to.not.equal(null);
      expect(blockMatch![0]).to.include('sortable: true,');
    });

    // The backend's read-through-relation i18n only covers cardinality-one
    // relations with an OWNED FK column (many-to-one / BelongsTo one-to-one —
    // see `getI18nTableRelations`, which excludes an inverse HasOne on
    // purpose: it has no physical column on this side, so the read handlers
    // never add a language-filtered companion load for it). A HasOne nav to a
    // table-strategy target therefore stays on its PRE-existing behaviour —
    // sortable/searchable/filterable like any other text display field — the
    // display-only treatment is FK-only, never HasOne.
    it('HasOne nav to a TABLE-strategy target is NOT display-only: sortable/searchable/filterable, unchanged', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

      expect(out).to.include("accessorFn: (row) => row.sectionTableDetail?.label ?? '',");
      expect(out).to.include("id: 'sectionTableDetail.label',");
      expect(out).to.not.include('sectionTableDetail?.labelI18n');
      expect(out).to.not.include('sectionTableDetail.labelI18nSearchText');

      const sectionTableDetailBlockMatch = out.match(/accessorFn: \(row\) => row\.sectionTableDetail\?\.label[\s\S]*?\n {4}\},/);
      expect(sectionTableDetailBlockMatch, 'sectionTableDetail column block must be present').to.not.equal(null);
      expect(sectionTableDetailBlockMatch![0]).to.include('sortable: true,');
      expect(sectionTableDetailBlockMatch![0]).to.include('searchable: true,');
      expect(sectionTableDetailBlockMatch![0]).to.include('filterable: true,');
      expect(sectionTableDetailBlockMatch![0]).to.include('exportable: true,');
      expect(sectionTableDetailBlockMatch![0]).to.not.include('translated server-side');
    });

    it('many-to-many to an EMBEDDED-i18n target resolves each row via resolveI18nValue (with the cast — finding 4), no sortable key', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

      expect(out).to.include(
        "accessorFn: (row) => (row.sections ?? []).map((section) => resolveI18nValue(section?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), section?.translatedLocales)).filter(Boolean).join(', '),",
      );
      expect(out).to.include("id: 'sections.labelI18nSearchText',");
      expect(out).to.include("relation: { association: 'sections' },");

      const sectionsBlockMatch = out.match(/accessorFn: \(row\) => \(row\.sections[\s\S]*?\n {4}\},/);
      expect(sectionsBlockMatch, 'sections column block must be present').to.not.equal(null);
      expect(sectionsBlockMatch![0]).to.not.include('sortable');
      expect(sectionsBlockMatch![0]).to.include('header: () =>');
    });

    it('imports resolveI18nValue from the shared @aurora barrel and does NOT import environment (finding 8)', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

      expect(out).to.match(/import \{[^}]*resolveI18nValue[^}]*\} from '@aurora';/);
      expect(out).to.not.include("from 'environments/environment'");
      expect(out).to.not.include('environment.lang.base');
    });

    it('full columns.ts render typechecks against a faithful ambient for every relation shape (finding 4)', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

      // Module augmentation: the base `IamWidgetWithI18nRelations` interface
      // (built by `buildAuroraTypesAmbient` from the fixture's OWN scalar
      // properties) is extended here with the relation nav-alias fields the
      // rendered columns.ts actually reads off `row` — exactly the pattern
      // `i18n-relational-coverage.test.ts` already uses for a plain FK.
      const RELATION_AMBIENT = `
declare module '@src/src/app/aurora.types' {
  export interface IamSection {
    id: string;
    labelI18n?: Record<string, string> | null;
    translatedLocales?: string[] | null;
  }
  export interface IamSectionTable {
    id: string;
    label: string;
  }
  export interface IamWidgetWithI18nRelations {
    section?: IamSection | null;
    sectionTable?: IamSectionTable | null;
    sectionDetail?: IamSection | null;
    sectionTableDetail?: IamSectionTable | null;
    sections?: Array<IamSection | null> | null;
  }
}
`;

      const diagnostics = typecheckRenderedFrontend({
        extraAmbient: RELATION_AMBIENT,
        fileName: '/iam/widget-with-i18n-relations/widget-with-i18n-relations.columns.ts',
        schema,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('relation column schema-load gating (finding 1)', () => {
    /**
     * A HasOne nav property carrying its OWN widget never emits a column
     * through this template (the form-body relational dispatch owns it
     * instead) — so it must NEVER trigger `getTargetDisplayFieldInfo`, which
     * loads the target schema off disk. Pointing its `modulePath` at a
     * module that does not exist proves the branch is truly skipped: if the
     * gate regressed to eager-load every relation property regardless of
     * widget, this render would throw "Schema file not found" instead of
     * succeeding.
     */
    const hasOneWithWidgetProp: Property = {
      name: 'archivedSection',
      relationship: {
        aggregateName: 'IamGhostSection',
        avoidConstraint: false,
        field: '',
        modulePath: 'iam/does-not-exist',
        type: 'one-to-one',
      },
      type: 'relationship',
      widget: { type: 'grid-select-element' } as Property['widget'],
    };

    const schema: ModuleDefinitionSchema = {
      aggregateName: 'IamHasOneWidgetGate',
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
        hasOneWithWidgetProp,
      ],
      boundedContextName: 'iam',
      hasAuditing: false,
      hasOAuth: false,
      hasTenant: false,
      moduleName: 'has-one-widget-gate',
      moduleNames: 'has-one-widget-gates',
    };

    it('a HasOne nav WITH a widget pointing at a non-existent modulePath does not throw (zero schema loads for a non-emitting branch)', () => {
      // No `withFixturesCwd`/`chdir` on purpose — if the template ever tried
      // to resolve `iam/does-not-exist` from the real cwd, this would throw
      // "Schema file not found", proving the eager-load gate is broken.
      expect(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema))).to.not.throw();
    });

    it('the HasOne-with-widget property emits no column referencing it at all', () => {
      const out = render(TEMPLATE_COLUMNS, buildTemplateData(schema));

      expect(out).to.not.include('archivedSection?.');
      expect(out).to.not.include('resolveI18nValue(row.archivedSection');
    });
  });

  describe('embed-mode column filter id matches the FK column it filters (finding 2)', () => {
    /**
     * `front.embedSupport: true` + an FK to an EMBEDDED-i18n target. Module
     * name deliberately avoids the substring "i18n" — `toPascalCase` renders
     * it as "I18N" (same digit/letter-boundary gotcha `i18n-embedded.ts`
     * documents for `toSnakeCase`), which would just make the assertions
     * below fragile without exercising anything new.
     */
    const embedToI18nTargetSchema: ModuleDefinitionSchema = {
      aggregateName: 'IamEmbedChild',
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
        {
          name: 'sectionId',
          nullable: true,
          relationship: {
            aggregateName: 'IamSection',
            avoidConstraint: false,
            field: 'section',
            modulePath: 'iam/section',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ],
      boundedContextName: 'iam',
      front: { displayField: 'name', embedSupport: true },
      hasAuditing: false,
      hasOAuth: false,
      hasTenant: false,
      moduleName: 'embed-child',
      moduleNames: 'embed-children',
    };

    it('get<Xxx>EmbedColumns filters on the searchTextName id — the SAME id the FK column actually emits, not a hardcoded ".name"', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(embedToI18nTargetSchema)));

      expect(out).to.include("id: 'section.labelI18nSearchText',");
      expect(out).to.include(
        "getEmbedChildStandaloneColumns(properties).filter((c) => c.id !== 'section.labelI18nSearchText');",
      );
      // The bug this locks against: the old hardcoded '.name' suffix would
      // never match the real (embedded-i18n) id, so the FK column would
      // survive filtering and leak into embed mode.
      expect(out).to.not.include("c.id !== 'section.name'");
    });
  });
});
