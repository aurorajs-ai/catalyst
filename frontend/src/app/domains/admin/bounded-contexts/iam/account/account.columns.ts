/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type IamAccount } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getAccountStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<IamAccount>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      label: () => translator?.translate('iam.account.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'type',
      id: 'type',
      label: () => translator?.translate('iam.account.Type') ?? 'Type',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      label: () => translator?.translate('iam.account.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'email',
      id: 'email',
      label: () => translator?.translate('iam.account.Email') ?? 'Email',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'username',
      id: 'username',
      label: () => translator?.translate('iam.account.Username') ?? 'Username',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      label: () => translator?.translate('iam.account.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'client.name',
      id: 'client.name',
      relation: { association: 'client' },
      label: () => translator?.translate('iam.account.Client') ?? 'Client',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'tags',
      id: 'tags',
      label: () => translator?.translate('iam.account.Tags') ?? 'Tags',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'scopes',
      id: 'scopes',
      label: () => translator?.translate('iam.account.Scopes') ?? 'Scopes',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'dApplicationCodes',
      id: 'dApplicationCodes',
      label: () => translator?.translate('iam.account.DApplicationCodes') ?? 'DApplicationCodes',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'dPermissions',
      id: 'dPermissions',
      label: () => translator?.translate('iam.account.DPermissions') ?? 'DPermissions',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'dTenants',
      id: 'dTenants',
      label: () => translator?.translate('iam.account.DTenants') ?? 'DTenants',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'user',
      id: 'user',
      label: () => translator?.translate('iam.account.User') ?? 'User',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
  ];
};
