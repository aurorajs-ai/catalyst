/**
 * grid-select-element server-paginated picker — detailMode view host.
 *
 * The detail shell owns the form's data in view mode, so it declares one `<rel>Picker` bundle per
 * grid-select-element property (`{ table, setState }` over the target LIST_CONFIG and standalone
 * columns) and the view frames bind its four members on the form.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const T_DETAIL = 'frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta';
const T_VIEW_FRAME = 'partials/form/view-frame.eta';
const T_VIEW_FRAME_TABBED = 'partials/form/view-frame-tabbed.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function templateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: 'M',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

function renderView(
  template: string,
  override?: (s: ModuleDefinitionSchema) => ModuleDefinitionSchema,
  moduleName = 'picker-view',
) {
  return withFixturesCwd(() => {
    const loaded = loadSchema('iam', moduleName);
    const schema = override ? override(loaded) : loaded;
    return { out: render(template, templateData(schema)), schema };
  });
}

/** Every widget on a tab, the state in which the detail shell includes the tabbed frame. */
function withTab(schema: ModuleDefinitionSchema): ModuleDefinitionSchema {
  const tabbed = (p: ModuleDefinitionSchema['aggregateProperties'][number]) => ({
    ...p,
    widget: p.widget ? { ...p.widget, tab: 'general' } : p.widget,
  });
  return { ...schema, aggregateProperties: schema.aggregateProperties.map(tabbed) };
}

/** The picker's four bindings on the form tag, for one relation. */
function expectBindings(out: string, rel: string): void {
  expect(out).to.include(`[${rel}Data]="${rel}Picker.table.data()"`);
  expect(out).to.include(`[${rel}Loading]="${rel}Picker.table.loading()"`);
  expect(out).to.include(`[${rel}Columns]="${rel}Columns"`);
  expect(out).to.include(`(${rel}StateChange)="${rel}Picker.setState($event)"`);
  expect(out).to.not.include(`[${rel}Options]`);
}

/** The text of the `<rel>Picker` bundle declaration. */
function pickerBlock(out: string, rel: string): string {
  const start = out.indexOf(`private readonly ${rel}List =`);
  const end = out.indexOf('};', out.indexOf(`protected readonly ${rel}Picker =`));
  expect(start, `${rel}List must be declared`).to.be.greaterThan(-1);
  expect(end, `${rel}Picker must be declared`).to.be.greaterThan(start);
  return out.slice(start, end + 2);
}

const PERMISSION_STUBS = {
  '/iam/permission/index.ts': `
import type { TypedDocumentNode } from '@apollo/client/core';
import type { DataTableColumnDef } from '@aurora';
import type { IamPermission } from '@src/src/app/aurora.types';
export const PERMISSION_LIST_CONFIG = { paginationKey: 'objects' as const, queryPagination: {} as unknown } as const;
export declare function getPermissionStandaloneColumns(options?: unknown): DataTableColumnDef<IamPermission>[];
export type _Unused = TypedDocumentNode;
`,
  '/iam/dotted-target/index.ts': `
import type { DataTableColumnDef } from '@aurora';
import type { IamDottedTarget } from '@src/src/app/aurora.types';
export const DOTTED_TARGET_LIST_CONFIG = { paginationKey: 'objects' as const, queryPagination: {} as unknown } as const;
export declare function getDottedTargetStandaloneColumns(options?: unknown): DataTableColumnDef<IamDottedTarget>[];
`,
  '/iam/picker-view/data-access/picker-view.detail-config.ts': `
import type { TypedDocumentNode } from '@apollo/client/core';
import type { IamPickerView } from '@src/src/app/aurora.types';
export const PICKER_VIEW_DETAIL_CONFIG = {
  objectKey: 'object' as const,
  queryObject: {} as unknown as TypedDocumentNode<{ object: IamPickerView | null }, unknown>,
} as const;
`,
  '/iam/picker-view/data-access/picker-view.list-config.ts': `
export const PICKER_VIEW_LIST_CONFIG = { paginationKey: 'objects' as const, queryPagination: {} as unknown } as const;
`,
  '/iam/picker-view/features/picker-view-form.component.ts': 'export declare class PickerViewFormComponent {}',
};

const TARGET_TYPES_AMBIENT = `
declare module '@src/src/app/aurora.types' {
  export type IamPermission = { id: string; code?: string | null; name?: string | null };
  export type IamDottedTarget = { id: string; code?: string | null };
}
`;

describe('frontend codegen — grid-select-element picker host, detailMode view', () => {
  describe('detail shell', () => {
    it('declares the paginated picker bundle over the target LIST_CONFIG and standalone columns', () => {
      const { out } = renderView(T_DETAIL);

      expect(out).to.include(
        'readonly permissionColumns: DataTableColumnDef<IamPermission>[] = getPermissionStandaloneColumns({ translator: this.transloco });',
      );
      expect(out).to.include('private readonly permissionList = useGraphqlList<IamPermission>(PERMISSION_LIST_CONFIG);');
      expect(out).to.include('usePaginatedDataTable<IamPermission>({');
      expect(out).to.include('paginate: (input) => this.permissionList.paginate(input),');
      expect(out).to.include('searchableColumnIds: getSearchableColumnIds(this.permissionColumns),');
      expect(out).to.include('protected readonly permissionPicker = {');
      expect(out).to.match(/import \{[^}]*\bPERMISSION_LIST_CONFIG\b[^}]*\} from '\.\.\/\.\.\/permission'/);
      expect(out).to.match(/import \{[^}]*\bgetPermissionStandaloneColumns\b[^}]*\} from '\.\.\/\.\.\/permission'/);
      expect(out).to.match(/import \{[^}]*\busePaginatedDataTable\b[^}]*\} from '@aurora'/);
      expect(out).to.match(/import \{[^}]*\buseGraphqlList\b[^}]*\} from '@aurora'/);
      expect(out).to.match(/import \{[^}]*\btype ServerTableState\b[^}]*\} from '@aurora'/);
    });

    it('imports a self-referential target list config once, from the own data-access folder', () => {
      const { out } = renderView(T_DETAIL, undefined, 'picker-self-parent');

      const imports = out.match(/\bPICKER_SELF_PARENT_LIST_CONFIG\b[^\n]*from '[^']+'/g) ?? [];
      expect(imports).to.have.lengthOf(1);
      expect(imports[0]).to.include("'../data-access/picker-self-parent.list-config'");
    });

    it('sets sort, pagination and search from a state change, refetches once, and never touches the filter', () => {
      const block = pickerBlock(renderView(T_DETAIL).out, 'permission');

      expect(block).to.include('this.permissionTable.sort.set(state.sorting);');
      expect(block).to.include('this.permissionTable.pagination.set(state.pagination);');
      expect(block).to.include('this.permissionTable.search.set(state.search);');
      expect(block.match(/refetch\(\)/g) ?? []).to.have.lengthOf(1);
      expect(block).to.not.include('filters');
    });

    it('requests the columns relations alone when the target label is flat', () => {
      const block = pickerBlock(renderView(T_DETAIL).out, 'permission');

      expect(block).to.include('relations: () => getRelationsNode(this.permissionColumns),');
    });

    it('merges the display-field relations of the target with the columns relations', () => {
      const block = pickerBlock(renderView(T_DETAIL).out, 'target');

      expect(block).to.include('relations: () => ({ tenant: true, ...getRelationsNode(this.targetColumns) }),');
    });

    it('declares no options signal for the widget and reads the scalar resolver shape', () => {
      const { out } = renderView(T_DETAIL);

      expect(out).to.not.include('permissionOptions');
      expect(out).to.not.include('targetOptions');
      expect(out).to.include("const item = this.route.snapshot.data['item'] as IamPickerView | null | undefined;");
    });

    it('typechecks', () => {
      const { out, schema } = renderView(T_DETAIL);

      const diagnostics = typecheckRenderedFrontend({
        extraAmbient: TARGET_TYPES_AMBIENT,
        fileName: '/iam/picker-view/features/picker-view-detail.component.ts',
        schema,
        siblingFiles: PERMISSION_STUBS,
        source: out,
      });

      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('view frames bind the four members on the form', () => {
    it('view-frame.eta', () => {
      const { out } = renderView(T_VIEW_FRAME);

      expectBindings(out, 'permission');
      expectBindings(out, 'target');
    });

    it('view-frame-tabbed.eta', () => {
      const { out } = renderView(T_VIEW_FRAME_TABBED, withTab);

      expectBindings(out, 'permission');
      expectBindings(out, 'target');
    });
  });
});
