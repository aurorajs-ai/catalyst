/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type IamTenant } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getTenantStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<IamTenant>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      label: () => translator?.translate('iam.tenant.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'parent.name',
      id: 'parent.name',
      relation: { association: 'parent' },
      label: () => translator?.translate('iam.tenant.ParentId') ?? 'Tenant',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      label: () => translator?.translate('iam.tenant.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      label: () => translator?.translate('iam.tenant.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'logo',
      id: 'logo',
      label: () => translator?.translate('iam.tenant.Logo') ?? 'Logo',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      label: () => translator?.translate('iam.tenant.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
