/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { BooleanCell, DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type OAuthRefreshToken } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getRefreshTokenStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<OAuthRefreshToken>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('o-auth.refresh-token.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.accessToken?.id ?? '',
      id: 'accessToken.id',
      size: 220,
      minSize: 140,
      relation: { association: 'accessToken' },
      label: () => translator?.translate('o-auth.refresh-token.AccessToken') ?? 'AccessToken',
      sortable: true,
      // NOT searchable/filterable: the search box and the filter UI default to 'iLike'
      // ('contains'), and this column's accessor is 'accessToken.id', a 'uuid' column —
      // Postgres has no 'uuid ~~* text' operator, so either would abort the paginate query.
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'tokenHash',
      id: 'tokenHash',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('o-auth.refresh-token.TokenHash') ?? 'TokenHash',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isRevoked',
      id: 'isRevoked',
      size: 100,
      label: () => translator?.translate('o-auth.refresh-token.IsRevoked') ?? 'IsRevoked',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'expiresAt',
      id: 'expiresAt',
      size: 165,
      label: () => translator?.translate('o-auth.refresh-token.ExpiresAt') ?? 'ExpiresAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
  ];
};
