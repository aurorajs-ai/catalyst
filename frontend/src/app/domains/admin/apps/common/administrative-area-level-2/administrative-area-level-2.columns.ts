/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type CommonAdministrativeAreaLevel2 } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getAdministrativeAreaLevel2StandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<CommonAdministrativeAreaLevel2>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('common.administrative-area-level-2.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.country?.name ?? '',
      id: 'country.name',
      size: 220,
      minSize: 140,
      relation: { association: 'country' },
      label: () => translator?.translate('common.administrative-area-level-2.Country') ?? 'Country',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'countryId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.administrativeAreaLevel1?.name ?? '',
      id: 'administrativeAreaLevel1.name',
      size: 220,
      minSize: 140,
      relation: { association: 'administrativeAreaLevel1' },
      label: () =>
        translator?.translate('common.administrative-area-level-2.AdministrativeAreaLevel1') ??
        'AdministrativeAreaLevel1',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'administrativeAreaLevel1Id' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('common.administrative-area-level-2.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalId',
      id: 'externalId',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('common.administrative-area-level-2.ExternalId') ?? 'ExternalId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('common.administrative-area-level-2.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'slug',
      id: 'slug',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('common.administrative-area-level-2.Slug') ?? 'Slug',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'latitude',
      id: 'latitude',
      size: 100,
      label: () =>
        translator?.translate('common.administrative-area-level-2.Latitude') ?? 'Latitude',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'longitude',
      id: 'longitude',
      size: 100,
      label: () =>
        translator?.translate('common.administrative-area-level-2.Longitude') ?? 'Longitude',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'zoom',
      id: 'zoom',
      size: 100,
      label: () => translator?.translate('common.administrative-area-level-2.Zoom') ?? 'Zoom',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'mapType',
      id: 'mapType',
      size: 120,
      label: () => translator?.translate('common.administrative-area-level-2.MapType') ?? 'MapType',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['ROADMAP', 'SATELLITE', 'HYBRID', 'TERRAIN'],
        i18nPrefix: 'common.administrative-area-level-2.MapType',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'common.administrative-area-level-2.MapType' },
        }),
    },
  ];
};
