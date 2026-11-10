/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.module.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type OAuthApplication } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getApplicationStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<OAuthApplication>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('o-auth.application.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('o-auth.application.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('o-auth.application.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'tokenEndpointAuthMethod',
      id: 'tokenEndpointAuthMethod',
      size: 120,
      label: () =>
        translator?.translate('o-auth.application.TokenEndpointAuthMethod') ??
        'TokenEndpointAuthMethod',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'o-auth.application.TokenEndpointAuthMethod' },
        }),
    },
    {
      accessorKey: 'isMaster',
      id: 'isMaster',
      size: 100,
      label: () => translator?.translate('o-auth.application.IsMaster') ?? 'IsMaster',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorFn: (row) =>
        (row.clients ?? [])
          .map((client) => client?.name)
          .filter(Boolean)
          .join(', '),
      id: 'clients.name',
      size: 220,
      minSize: 140,
      relation: { association: 'clients' },
      label: () => translator?.translate('o-auth.application.Clients') ?? 'Clients',
      header: () => translator?.translate('o-auth.application.Clients') ?? 'Clients',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
