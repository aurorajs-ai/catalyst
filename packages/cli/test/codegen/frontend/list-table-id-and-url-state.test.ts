/**
 * Frontend codegen — table identity and URL working state in the generated list
 * (change `add-table-identity-and-url-working-state`, group 11).
 *
 * The list component declares a stable `tableId` (`<bc>.<module>.list`), binds
 * it to `au-column-toggle`, binds its working state to the URL through
 * `useUrlWorkingState` (route-owning lists only) and hydrates the paginated
 * table from the state the route resolver parsed. The list resolver parses the
 * URL (or the stored copy) once and fetches the first page with that state.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const MODULE_DIR = `${getTemplatesDir()}/frontend/module/__module_name__`;
const LIST_TEMPLATE = `${MODULE_DIR}/features/__module_name__-list.component.ts.eta`;
const RESOLVERS_TEMPLATE = `${MODULE_DIR}/data-access/__module_name__.resolvers.ts.eta`;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

function schemaOf(overrides: Record<string, unknown>): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamTag',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'tag',
    moduleNames: 'tags',
    ...overrides,
  } as unknown as ModuleDefinitionSchema;
}

const TAG = schemaOf({});

const BUSINESS_PARTNER = schemaOf({
  aggregateName: 'BusinessPartnerPortalBusinessPartner',
  boundedContextName: 'business-partner-portal',
  moduleName: 'business-partner',
  moduleNames: 'business-partners',
});

const EMBED = schemaOf({ front: { embedSupport: true } });

const CUSTOM_FIELDS = schemaOf({ hasCustomFields: true });

const CUSTOM_FIELDS_EMBED = schemaOf({ front: { embedSupport: true }, hasCustomFields: true });

/** A selector relation (`permissionOptions`) loaded by the resolver in dialog mode. */
const RELATIONAL_DIALOG = schemaOf({
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    {
      name: 'permissionId',
      nullable: false,
      relationship: { aggregateName: 'IamPermission', avoidConstraint: false, field: 'permission', modulePath: 'iam/permission', type: 'many-to-one' },
      type: 'relationship',
      widget: { type: 'search-select' },
    },
  ],
  front: { detailMode: 'dialog' },
  moduleName: 'label',
  moduleNames: 'labels',
});

const COLUMNS_EXCLUDED = schemaOf({
  excludedFiles: ['src/app/domains/admin/apps/iam/tag/tag.columns.ts'],
});

/* The list and the resolvers resolve each relation target from the blueprint on disk, so they render from the fixtures. */
const renderFromFixtures = (template: string, schema: ModuleDefinitionSchema): string => {
  const previous = process.cwd();
  process.chdir(join(dirname(fileURLToPath(import.meta.url)), '__fixtures__'));
  try {
    return render(template, buildTemplateData(schema));
  } finally {
    process.chdir(previous);
  }
};
const renderList = (schema: ModuleDefinitionSchema): string => renderFromFixtures(LIST_TEMPLATE, schema);
const renderResolvers = (schema: ModuleDefinitionSchema): string => renderFromFixtures(RESOLVERS_TEMPLATE, schema);

function listResolverBlock(out: string, mod: string): string {
  const match = out.match(new RegExp(`export const ${mod}ListResolver[\\s\\S]*?\\n};`));
  expect(match, 'ListResolver must be present').to.not.be.null;
  return match![0];
}

describe('frontend codegen — list component: table identity and URL working state', () => {
  describe('tableId', () => {
    it('iam/tag emits iam.tag.list and binds it to au-column-toggle', () => {
      const out = renderList(TAG);

      expect(out).to.include("protected readonly tableId = 'iam.tag.list';");
      expect(out).to.match(/<au-column-toggle[^>]*\[tableId\]="tableId"/);
    });

    it('an embeddable list keeps the .list id standalone and uses a distinct .embed id in embed mode', () => {
      const out = renderList(EMBED);

      expect(out).to.match(
        /protected readonly tableId = computed\(\(\) => \(this\.mode\(\) === 'embed' \? 'iam\.tag\.embed' : 'iam\.tag\.list'\)\);/,
      );
      expect(out).to.match(/<au-column-toggle[^>]*\[tableId\]="tableId\(\)"/);
      // The route owns the URL only in standalone mode, so the binding keeps the standalone id.
      expect(out).to.include("tableId: 'iam.tag.list',");
    });

    it('a non-embeddable list has no .embed id', () => {
      expect(renderList(TAG)).to.not.include('.embed');
    });

    it('multi-word segments keep camelCase: businessPartnerPortal.businessPartner.list', () => {
      const out = renderList(BUSINESS_PARTNER);

      expect(out).to.include("protected readonly tableId = 'businessPartnerPortal.businessPartner.list';");
      expect(out).to.match(/<au-column-toggle[^>]*\[tableId\]="tableId"/);
    });
  });

  describe('useUrlWorkingState wiring', () => {
    it('standalone list passes the tableId, the resolved parse and an always-on gate', () => {
      const out = renderList(TAG);

      expect(out).to.include('useUrlWorkingState({');
      expect(out).to.include('tableId: this.tableId,');
      expect(out).to.include('paginated: this.paginated,');
      expect(out).to.include('resolved: this.dataResolved?.workingState,');
      expect(out).to.include('enabled: () => true,');
      expect(out).to.include('useUrlWorkingState');
      expect(out).to.match(/import \{[^}]*useUrlWorkingState[^}]*\} from '@aurora'/);
      expect(out).to.not.include("this.mode() === 'standalone'");
    });

    it('embed-capable list gates the binding on standalone mode and keeps the ngOnInit refetch', () => {
      const out = renderList(EMBED);

      expect(out).to.include("enabled: () => this.mode() === 'standalone',");
      expect(out).to.match(/ngOnInit\(\): void \{[\s\S]*?if \(this\.mode\(\) === 'embed'\) \{\s*void this\.paginated\.refetch\(\);/);
    });

    it('builds the metadata with the page size default and no deferred prefix without custom fields', () => {
      const out = renderList(TAG);

      expect(out).to.match(/buildWorkingStateMetadata\(this\.baseColumns, \{\s*defaultPageSize: DEFAULT_PAGE_SIZE,?\s*\}\)/);
      expect(out).to.not.include('deferredColumnPrefixes');
      expect(out).to.not.include('deferredMetadata');
      expect(out).to.not.include('deferSearch');
    });
  });

  describe('hydration from the resolver', () => {
    it('hydrates usePaginatedDataTable with the resolved state', () => {
      const out = renderList(TAG);

      expect(out).to.include('initialState: this.dataResolved?.workingState.state,');
    });

    it('always seeds the first page from the resolver data, in every shape', () => {
      for (const schema of [TAG, EMBED, RELATIONAL_DIALOG, CUSTOM_FIELDS]) {
        const out = renderList(schema);

        expect(out, schema.moduleName).to.match(
          /constructor\(\) \{\s*if \(this\.dataResolved\?\.pagination\) \{\s*this\.paginated\.seed\(this\.dataResolved\.pagination\);/,
        );
        expect(out, schema.moduleName).to.not.include("data['pagination'] as DataTableData");
      }
    });

    it('types the resolved data with the unified shape', () => {
      const out = renderList(TAG);

      expect(out).to.include("this.route.snapshot.data['pagination'] as");
      expect(out).to.include('pagination: DataTableData<IamTag> | undefined;');
      expect(out).to.include('workingState: ResolvedWorkingState;');
    });

    it('embed mode never reads the resolver data', () => {
      const out = renderList(EMBED);

      expect(out).to.match(/dataResolved =\s*this\.mode\(\) === 'embed'\s*\? null/);
    });

    it('binds the filter value of au-table-filters to the filter atom', () => {
      const out = renderList(TAG);

      expect(out).to.include('[value]="paginated.filters.value()"');
      expect(out).to.match(/<au-table-filters[\s\S]*?\[value\]="paginated\.filters\.value\(\)"[\s\S]*?\/>/);
    });
  });

  describe('custom fields (hasCustomFields: true)', () => {
    it('the catalog signal has no initialValue and does not swallow a failed fetch', () => {
      const out = renderList(CUSTOM_FIELDS);
      const catalog = out.match(/private readonly customFieldCatalog = toSignal\([\s\S]*?\);\n/);

      expect(catalog, 'customFieldCatalog signal').to.not.be.null;
      expect(catalog![0]).to.not.include('initialValue');
      expect(catalog![0]).to.not.include('catchError');
      expect(out).to.not.include('catchError');
    });

    it('the metadata defers custom-field columns and the late metadata waits for the catalog', () => {
      const out = renderList(CUSTOM_FIELDS);

      expect(out).to.include('deferredColumnPrefixes: [CUSTOM_FIELD_COLUMN_PREFIX]');
      expect(out).to.match(
        /deferredMetadata: \(\) =>\s*this\.customFieldCatalog\(\) === undefined\s*\? undefined\s*: buildWorkingStateMetadata\(this\.customFieldColumns\(\), \{\s*defaultPageSize: DEFAULT_PAGE_SIZE,?\s*\}\)/,
      );
    });

    it('declares deferSearch in the metadata, so a non-empty search waits for the definitions', () => {
      const out = renderList(CUSTOM_FIELDS);

      expect(out).to.match(
        /metadata: buildWorkingStateMetadata\(this\.baseColumns, \{\s*defaultPageSize: DEFAULT_PAGE_SIZE,\s*deferredColumnPrefixes: \[CUSTOM_FIELD_COLUMN_PREFIX\],\s*deferSearch: true,?\s*\}\)/,
      );
      // The late metadata describes columns that already exist: nothing is left to wait for.
      const start = out.indexOf('deferredMetadata:');
      expect(start, 'deferredMetadata block').to.be.greaterThan(-1);
      const late = out.slice(start, out.indexOf('resolved:', start));
      expect(late).to.not.include('deferSearch');
    });

    it('the table shows its loading state while the deferred filter waits', () => {
      expect(renderList(CUSTOM_FIELDS)).to.include('[loading]="paginated.loading() || urlState.pending()"');
      expect(renderList(CUSTOM_FIELDS_EMBED)).to.include('[loading]="paginated.loading() || urlState.pending()"');
    });
  });

  describe('views manager (au-data-table-views)', () => {
    it('the loading state waits for the active view in every module, custom fields or not', () => {
      for (const schema of [TAG, EMBED, CUSTOM_FIELDS]) {
        expect(renderList(schema), schema.moduleName).to.include('[loading]="paginated.loading() || urlState.pending()"');
      }
      expect(renderList(TAG)).to.not.include('[loading]="paginated.loading()"');
    });

    it('a standalone-only list emits the manager beside the search, bound to its binding and column toggle', () => {
      const out = renderList(TAG);

      expect(out).to.match(/<au-column-toggle\s+#columnToggle\b/);
      expect(out).to.match(
        /<au-data-table-views[^>]*\[tableId\]="tableId"[^>]*\[workingState\]="urlState"[^>]*\[columnToggle\]="columnToggle"[^>]*\[columns\]="filterableColumns\(\)"/,
      );
      expect(out).to.not.match(/<au-data-table-views[^>]*\[relationSources\]/);
      expect(out).to.not.match(/@if \(mode\(\) === 'standalone'\) \{\s*<au-data-table-views/);
      expect(out.indexOf('<au-table-search')).to.be.lessThan(out.indexOf('<au-data-table-views'));
      expect(out).to.match(/import \{[^}]*DataTableViews[^}]*\} from '@aurora'/);
      expect(out).to.match(/imports: \[[^\]]*DataTableViews,/);
    });

    it('an embed-capable list renders the manager only in standalone mode', () => {
      const out = renderList(EMBED);
      const at = out.indexOf('<au-data-table-views');

      expect(at).to.be.greaterThan(-1);
      expect(out.slice(0, at)).to.match(/@if \(mode\(\) === 'standalone'\) \{\s*$/);
      expect(out).to.match(/<au-data-table-views[^>]*\[tableId\]="tableId\(\)"/);
    });

    it('passes the relation filter sources only when the list has relation filters', () => {
      const previous = process.cwd();
      process.chdir(join(dirname(fileURLToPath(import.meta.url)), '__fixtures__'));
      try {
        const schema = loadSchema('iam', 'typed-filters');
        const out = render(LIST_TEMPLATE, buildTemplateData(schema));

        expect(out).to.match(/<au-data-table-views[^>]*\[relationSources\]="relationFilterSources"/);
      } finally {
        process.chdir(previous);
      }
    });
  });
});

describe('frontend codegen — list resolver: URL working state', () => {
  it('parses the entry once with the module tableId and the columns metadata', () => {
    const list = listResolverBlock(renderResolvers(TAG), 'tag');

    expect(list).to.include('}> = (route) => {');
    expect(list).to.include('const columns = getTagStandaloneColumns();');
    expect(list).to.match(/resolveListWorkingState\(route, \{\s*tableId: 'iam\.tag\.list',/);
    expect(list).to.include('metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE })');
    expect(list).to.not.include('deferredColumnPrefixes');
    expect(list).to.not.include('deferSearch');
  });

  it('multi-word segments keep camelCase in the resolver tableId', () => {
    const list = listResolverBlock(renderResolvers(BUSINESS_PARTNER), 'businessPartner');

    expect(list).to.include("tableId: 'businessPartnerPortal.businessPartner.list'");
  });

  it('builds the query from the parsed state: sort, search, filter, offset and limit', () => {
    const list = listResolverBlock(renderResolvers(TAG), 'tag');

    expect(list).to.include('buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : [])');
    expect(list).to.include('buildSearchWhere(state.search, getSearchableColumnIds(columns))');
    expect(list).to.include('buildFilterWhere(state.filter, columns)');
    expect(list).to.include('offset: state.page * state.size,');
    expect(list).to.include('limit: state.size,');
    expect(list).to.include('where,');
    expect(list).to.not.include('offset: 0');
  });

  it('does not fetch while a deferred filter waits, and returns the unified shape', () => {
    const list = listResolverBlock(renderResolvers(TAG), 'tag');

    expect(list).to.match(/workingState\.skipFetch\s*\?\s*of\(undefined\)\s*:\s*queryPaginate<IamTag>\(/);
    expect(list).to.include('return forkJoin({ pagination: pagination$, workingState: of(workingState) });');
    expect(list).to.include('pagination: DataTableData<IamTag> | undefined;');
    expect(list).to.include('workingState: ResolvedWorkingState;');
  });

  it('imports the columns factory and the runtime helpers unconditionally when the columns file is emitted', () => {
    const out = renderResolvers(TAG);

    expect(out).to.include("from '../tag.columns'");
    expect(out).to.match(/import \{[^}]*getTagStandaloneColumns[^}]*\} from '\.\.\/tag\.columns'/);
    for (const symbol of [
      'buildFilterWhere',
      'buildSearchWhere',
      'buildSortOrder',
      'buildWorkingStateMetadata',
      'getSearchableColumnIds',
      'resolveListWorkingState',
      'type ResolvedWorkingState',
    ]) {
      expect(out, symbol).to.match(new RegExp(`import \\{[^}]*${symbol}[^}]*\\} from '@aurora'`));
    }
    expect(out).to.match(/import \{[^}]*\bforkJoin\b[^}]*\} from 'rxjs'/);
    expect(out).to.match(/import \{[^}]*\bof\b[^}]*\} from 'rxjs'/);
  });

  it('a relational list keeps its option loaders and returns { pagination, workingState, ...options }', () => {
    const list = listResolverBlock(renderResolvers(RELATIONAL_DIALOG), 'label');

    expect(list).to.include('pagination: DataTableData<IamLabel> | undefined;');
    expect(list).to.include('workingState: ResolvedWorkingState;');
    expect(list).to.include('permissionOptions: IamPermission[];');
    expect(list).to.include('const permissionOptions$ = queryGet(');
    expect(list).to.include(
      'return forkJoin({ pagination: pagination$, workingState: of(workingState), permissionOptions: permissionOptions$ });',
    );
    expect(list).to.include('offset: state.page * state.size,');
  });

  it('a relational list without option loaders still returns the unified shape', () => {
    const list = listResolverBlock(
      renderResolvers({ ...RELATIONAL_DIALOG, front: { detailMode: 'view' } } as ModuleDefinitionSchema),
      'label',
    );

    expect(list).to.include('return forkJoin({ pagination: pagination$, workingState: of(workingState) });');
    expect(list).to.not.include('permissionOptions');
  });

  it('hasCustomFields passes the deferred prefix and still requests customFieldValues', () => {
    const out = renderResolvers(CUSTOM_FIELDS);
    const list = listResolverBlock(out, 'tag');

    expect(list).to.match(/metadata: buildWorkingStateMetadata\(columns, \{\s*defaultPageSize: DEFAULT_PAGE_SIZE,\s*deferredColumnPrefixes: \[CUSTOM_FIELD_COLUMN_PREFIX\],\s*deferSearch: true,?\s*\}\)/);
    expect(list).to.include('customFieldValues: true');
    expect(out).to.match(/import \{[^}]*CUSTOM_FIELD_COLUMN_PREFIX[^}]*\} from '@aurora'/);
  });

  it('a module that excludes the columns file keeps the fixed-default resolver', () => {
    const out = renderResolvers(COLUMNS_EXCLUDED);
    const list = listResolverBlock(out, 'tag');

    expect(out).to.not.include('tag.columns');
    expect(out).to.not.include('resolveListWorkingState');
    expect(out).to.not.include('workingState');
    expect(list).to.include('offset: 0,');
    expect(list).to.include('limit: DEFAULT_PAGE_SIZE,');
  });
});
