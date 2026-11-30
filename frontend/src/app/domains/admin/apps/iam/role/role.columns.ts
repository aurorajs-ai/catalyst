/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type IamRole } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getRoleStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<IamRole>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('iam.role.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('iam.role.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('iam.role.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'defaultRedirection',
      id: 'defaultRedirection',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('iam.role.DefaultRedirection') ?? 'DefaultRedirection',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'hasHiddenVerticalNavigation',
      id: 'hasHiddenVerticalNavigation',
      size: 100,
      label: () =>
        translator?.translate('iam.role.HasHiddenVerticalNavigation') ??
        'HasHiddenVerticalNavigation',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'isMaster',
      id: 'isMaster',
      size: 100,
      label: () => translator?.translate('iam.role.IsMaster') ?? 'IsMaster',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorFn: (row) =>
        (row.permissions ?? [])
          .map((permission) => permission?.name)
          .filter(Boolean)
          .join(', '),
      id: 'permissions.name',
      size: 220,
      minSize: 140,
      relation: { association: 'permissions' },
      label: () => translator?.translate('iam.role.Permissions') ?? 'Permissions',
      header: () => translator?.translate('iam.role.Permissions') ?? 'Permissions',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.accounts ?? [])
          .map((account) => account?.email)
          .filter(Boolean)
          .join(', '),
      id: 'accounts.email',
      size: 220,
      minSize: 140,
      relation: { association: 'accounts' },
      label: () => translator?.translate('iam.role.Accounts') ?? 'Accounts',
      header: () => translator?.translate('iam.role.Accounts') ?? 'Accounts',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
