/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-1.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type CommonAdministrativeAreaLevel1 } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getAdministrativeAreaLevel1StandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<CommonAdministrativeAreaLevel1>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('common.administrative-area-level-1.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      // `common_country` has no `name` column — it lives in the `countryI18n` companion
      // table, merged only by country's own read handlers, never by a generic eager-loaded
      // relation. iso3166Alpha2 is a real column on the target table, so sort/search/filter
      // keep working here.
      accessorFn: (row) => row.country?.iso3166Alpha2 ?? '',
      id: 'country.iso3166Alpha2',
      size: 220,
      minSize: 140,
      relation: { association: 'country' },
      label: () => translator?.translate('common.administrative-area-level-1.Country') ?? 'Country',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('common.administrative-area-level-1.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'customCode',
      id: 'customCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('common.administrative-area-level-1.CustomCode') ?? 'CustomCode',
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
      label: () => translator?.translate('common.administrative-area-level-1.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'slug',
      id: 'slug',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('common.administrative-area-level-1.Slug') ?? 'Slug',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'latitude',
      id: 'latitude',
      size: 100,
      label: () =>
        translator?.translate('common.administrative-area-level-1.Latitude') ?? 'Latitude',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'longitude',
      id: 'longitude',
      size: 100,
      label: () =>
        translator?.translate('common.administrative-area-level-1.Longitude') ?? 'Longitude',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'zoom',
      id: 'zoom',
      size: 100,
      label: () => translator?.translate('common.administrative-area-level-1.Zoom') ?? 'Zoom',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'mapType',
      id: 'mapType',
      size: 120,
      label: () => translator?.translate('common.administrative-area-level-1.MapType') ?? 'MapType',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'common.administrative-area-level-1.MapType' },
        }),
    },
  ];
};
