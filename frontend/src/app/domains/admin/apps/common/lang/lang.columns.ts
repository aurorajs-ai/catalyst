/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type CommonLang } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getLangStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<CommonLang>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('common.lang.RowId') ?? 'RowId',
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
      label: () => translator?.translate('common.lang.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'image',
      id: 'image',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('common.lang.Image') ?? 'Image',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'iso6392',
      id: 'iso6392',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('common.lang.Iso6392') ?? 'Iso6392',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'iso6393',
      id: 'iso6393',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('common.lang.Iso6393') ?? 'Iso6393',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'ietf',
      id: 'ietf',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('common.lang.Ietf') ?? 'Ietf',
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
      label: () => translator?.translate('common.lang.ExternalId') ?? 'ExternalId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'dir',
      id: 'dir',
      size: 120,
      label: () => translator?.translate('common.lang.Dir') ?? 'Dir',
      sortable: true,
      filterable: true,
      filter: { type: 'enum', options: ['LTR', 'RTL'], i18nPrefix: 'common.lang.Dir' },
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'common.lang.Dir' } }),
    },
    {
      accessorKey: 'sort',
      id: 'sort',
      size: 100,
      label: () => translator?.translate('common.lang.Sort') ?? 'Sort',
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
      label: () => translator?.translate('common.lang.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
