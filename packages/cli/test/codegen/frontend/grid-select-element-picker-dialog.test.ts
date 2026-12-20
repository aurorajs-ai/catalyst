/**
 * grid-select-element server-paginated picker — detailMode dialog host.
 *
 * In dialog mode the list component owns the form's data, so it declares the same `<rel>Picker`
 * bundle as the detail shell and `dialog-frame.eta` binds it on the standalone form and on the
 * form-embed. The embed parent FK has no input on the form-embed, so its branch does not bind it.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.ts';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const T_LIST = 'frontend/module/__module_name__/features/__module_name__-list.component.ts.eta';

function renderList(): { out: string; schema: ModuleDefinitionSchema } {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const schema = loadSchema('iam', 'picker-dialog');
    const out = render(T_LIST, {
      gender: GENDER,
      genderKey: 'M',
      isI18n: hasI18nProperties(schema.aggregateProperties),
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    });
    return { out, schema };
  } finally {
    process.chdir(previous);
  }
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

/** The `<au-picker-dialog-form-embed ... />` tag and the `<au-picker-dialog-form ... />` tag. */
function formTags(out: string): { embed: string; standalone: string } {
  const embed = out.match(/<au-picker-dialog-form-embed[\s\S]*?\/>/);
  const standalone = out.match(/<au-picker-dialog-form\n[\s\S]*?\/>/);
  expect(embed, 'embed form tag').to.not.be.null;
  expect(standalone, 'standalone form tag').to.not.be.null;
  return { embed: embed![0], standalone: standalone![0] };
}

const STUBS: Record<string, string> = {
  '/iam/permission/permission.columns.ts': `
import type { DataTableColumnDef } from '@aurora';
import type { IamPermission } from '@src/src/app/aurora.types';
export declare function getPermissionStandaloneColumns(options?: unknown): DataTableColumnDef<IamPermission>[];
`,
  '/iam/role/role.columns.ts': `
import type { DataTableColumnDef } from '@aurora';
import type { IamRole } from '@src/src/app/aurora.types';
export declare function getRoleStandaloneColumns(options?: unknown): DataTableColumnDef<IamRole>[];
`,
  '/iam/tenant/tenant.columns.ts': `
import type { DataTableColumnDef } from '@aurora';
import type { IamTenant } from '@src/src/app/aurora.types';
export declare function getTenantStandaloneColumns(options?: unknown): DataTableColumnDef<IamTenant>[];
`,
  '/iam/picker-dialog/picker-dialog.columns.ts': `
import type { DataTableColumnDef } from '@aurora';
import type { IamPickerDialog } from '@src/src/app/aurora.types';
export declare function getPickerDialogStandaloneColumns(options?: unknown): DataTableColumnDef<IamPickerDialog>[];
export declare function getPickerDialogEmbedColumns(options?: unknown): DataTableColumnDef<IamPickerDialog>[];
`,
  '/iam/picker-dialog/data-access/picker-dialog.list-config.ts': 'export const PICKER_DIALOG_LIST_CONFIG = { paginationKey: "objects" as const, queryPagination: {} as unknown } as const;',
  '/iam/picker-dialog/data-access/picker-dialog.detail-config.ts': 'export const PICKER_DIALOG_DETAIL_CONFIG = { objectKey: "object" as const, queryObject: {} as unknown } as const;',
  '/iam/picker-dialog/features/picker-dialog-form.component.ts': 'export declare class PickerDialogFormComponent {}',
  '/iam/picker-dialog/features/picker-dialog-form-embed.component.ts': 'export declare class PickerDialogFormEmbedComponent {}',
  '/iam/picker-dialog/features/picker-dialog-list-actions-cell.component.ts': 'export declare class PickerDialogListActionsCell {}',
  '/iam/permission/data-access.ts': 'export const PERMISSION_LIST_CONFIG = { paginationKey: "objects" as const, queryPagination: {} as unknown } as const;',
  '/iam/role/data-access.ts': 'export const ROLE_LIST_CONFIG = { paginationKey: "objects" as const, queryPagination: {} as unknown } as const;',
  '/iam/tenant/data-access.ts': `
import type { TypedDocumentNode } from '@apollo/client/core';
import type { IamTenant } from '@src/src/app/aurora.types';
export const TENANT_LIST_CONFIG = {
  paginationKey: 'objects' as const,
  queryPagination: {} as unknown,
  getKey: 'objects' as const,
  queryGet: {} as unknown as TypedDocumentNode<{ objects: IamTenant[] }, unknown>,
} as const;
`,
};

const TARGET_TYPES_AMBIENT = `
declare module '@src/src/app/aurora.types' {
  export type IamPermission = { id: string; code?: string | null; name?: string | null };
  export type IamRole = { id: string; name?: string | null };
  export type IamTenant = { id: string; name?: string | null };
}
`;

describe('frontend codegen — grid-select-element picker host, detailMode dialog', () => {
  it('declares one paginated picker bundle per widget in the list component', () => {
    const { out } = renderList();

    for (const [rel, aggregate, upper, pascal] of [
      ['permission', 'IamPermission', 'PERMISSION', 'Permission'],
      ['role', 'IamRole', 'ROLE', 'Role'],
    ]) {
      expect(out).to.include(`readonly ${rel}Columns: DataTableColumnDef<${aggregate}>[] = get${pascal}StandaloneColumns({ translator: this.transloco });`);
      expect(out).to.include(`private readonly ${rel}List = useGraphqlList<${aggregate}>(${upper}_LIST_CONFIG);`);
      expect(out).to.include(`usePaginatedDataTable<${aggregate}>({`);
      expect(out).to.include(`searchableColumnIds: getSearchableColumnIds(this.${rel}Columns),`);
      expect(out).to.include(`protected readonly ${rel}Picker = {`);
      expect(out).to.include(`this.${rel}Table.search.set(state.search);`);
    }
    expect(out).to.match(/import \{[^}]*\buseGraphqlList\b[^}]*\} from '@aurora'/);
    expect(out).to.match(/import \{[^}]*\btype ServerTableState\b[^}]*\} from '@aurora'/);
    expect(out).to.match(/import \{ PERMISSION_LIST_CONFIG \} from '\.\.\/\.\.\/permission\/data-access'/);
    expect(out).to.match(/import \{ ROLE_LIST_CONFIG \} from '\.\.\/\.\.\/role\/data-access'/);
  });

  it('binds the picker on the standalone form for every widget', () => {
    const { standalone } = formTags(renderList().out);

    for (const rel of ['permission', 'role']) {
      expect(standalone).to.include(`[${rel}Data]="${rel}Picker.table.data()"`);
      expect(standalone).to.include(`[${rel}Loading]="${rel}Picker.table.loading()"`);
      expect(standalone).to.include(`[${rel}Columns]="${rel}Columns"`);
      expect(standalone).to.include(`(${rel}StateChange)="${rel}Picker.setState($event)"`);
      expect(standalone).to.not.include(`[${rel}Options]`);
    }
  });

  it('binds the same picker on the form-embed, except the embed parent FK', () => {
    const { embed } = formTags(renderList().out);

    expect(embed).to.include('[roleData]="rolePicker.table.data()"');
    expect(embed).to.include('[roleLoading]="rolePicker.table.loading()"');
    expect(embed).to.include('[roleColumns]="roleColumns"');
    expect(embed).to.include('(roleStateChange)="rolePicker.setState($event)"');
    expect(embed).to.not.include('permission');
    expect(embed).to.include('[tenantOptions]="tenantOptions()"');
  });

  it('issues no option query for the widget on embed init and keeps the sync one', () => {
    const { out } = renderList();
    const init = out.match(/ngOnInit\(\): void \{[\s\S]*?\n {2}\}\n/)![0];

    expect(init).to.include('TENANT_LIST_CONFIG.queryGet');
    expect(init).to.not.include('ROLE_LIST_CONFIG');
    expect(init).to.not.include('PERMISSION_LIST_CONFIG');
    expect(out).to.not.match(/import \{[^}]*ROLE_LIST_CONFIG[^}]*\} from '[^']*role\/data-access\/role\.list-config'/);
  });

  it('holds no options in dataResolved for the widget and declares each picker once', () => {
    const { out } = renderList();

    expect(out).to.not.include('roleOptions');
    expect(out).to.not.include('permissionOptions');
    expect(out).to.include('tenantOptions: IamTenant[];');
    expect(count(out, 'protected readonly rolePicker = {')).to.equal(1);
    expect(count(out, 'protected readonly permissionPicker = {')).to.equal(1);
  });

  it('typechecks', () => {
    const { out, schema } = renderList();

    const diagnostics = typecheckRenderedFrontend({
      extraAmbient: TARGET_TYPES_AMBIENT,
      fileName: '/iam/picker-dialog/features/picker-dialog-list.component.ts',
      schema,
      siblingFiles: STUBS,
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });
});
