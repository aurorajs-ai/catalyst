/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type IamPermission } from '@src/src/app/aurora.types';

export const getPermissionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<IamPermission>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('iam.permission.RowId') ?? 'RowId',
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
      label: () => translator?.translate('iam.permission.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.boundedContext?.name ?? '',
      id: 'boundedContext.name',
      size: 220,
      minSize: 140,
      relation: { association: 'boundedContext' },
      label: () => translator?.translate('iam.permission.BoundedContext') ?? 'BoundedContext',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'boundedContextId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.roles ?? [])
          .map((role) => role?.name)
          .filter(Boolean)
          .join(', '),
      id: 'roles.name',
      size: 220,
      minSize: 140,
      relation: { association: 'roles' },
      label: () => translator?.translate('iam.permission.Roles') ?? 'Roles',
      header: () => translator?.translate('iam.permission.Roles') ?? 'Roles',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getPermissionEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<IamPermission>[] =>
  getPermissionStandaloneColumns(properties).filter((c) => c.id !== 'boundedContext.name');
