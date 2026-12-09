/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type OAuthClient } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getClientStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<OAuthClient>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('o-auth.client.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'grantType',
      id: 'grantType',
      size: 120,
      label: () => translator?.translate('o-auth.client.GrantType') ?? 'GrantType',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['AUTHORIZATION_CODE', 'CLIENT_CREDENTIALS', 'REFRESH_TOKEN'],
        i18nPrefix: 'o-auth.client.GrantType',
      },
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'o-auth.client.GrantType' } }),
    },
    {
      accessorFn: (row) =>
        (row.applications ?? [])
          .map((application) => application?.name)
          .filter(Boolean)
          .join(', '),
      id: 'applications.name',
      size: 220,
      minSize: 140,
      relation: { association: 'applications' },
      label: () => translator?.translate('o-auth.client.Applications') ?? 'Applications',
      header: () => translator?.translate('o-auth.client.Applications') ?? 'Applications',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'scopeOptions',
      id: 'scopeOptions',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('o-auth.client.ScopeOptions') ?? 'ScopeOptions',
      sortable: true,
      filterable: true,
      filter: { type: 'textArray' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('o-auth.client.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isMaster',
      id: 'isMaster',
      size: 100,
      label: () => translator?.translate('o-auth.client.IsMaster') ?? 'IsMaster',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'authUrl',
      id: 'authUrl',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('o-auth.client.AuthUrl') ?? 'AuthUrl',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'redirect',
      id: 'redirect',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('o-auth.client.Redirect') ?? 'Redirect',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'accessTokenLifetimeSeconds',
      id: 'accessTokenLifetimeSeconds',
      size: 100,
      label: () =>
        translator?.translate('o-auth.client.AccessTokenLifetimeSeconds') ??
        'AccessTokenLifetimeSeconds',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'refreshTokenLifetimeSeconds',
      id: 'refreshTokenLifetimeSeconds',
      size: 100,
      label: () =>
        translator?.translate('o-auth.client.RefreshTokenLifetimeSeconds') ??
        'RefreshTokenLifetimeSeconds',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('o-auth.client.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
