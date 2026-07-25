/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderPositionEvent } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getPositionEventStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderPositionEvent>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.position-event.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.position?.status ?? '',
      id: 'position.status',
      size: 220,
      minSize: 140,
      relation: { association: 'position' },
      label: () => translator?.translate('gap-finder.position-event.Position') ?? 'Position',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'kind',
      id: 'kind',
      size: 120,
      label: () => translator?.translate('gap-finder.position-event.Kind') ?? 'Kind',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.position-event.Kind' } }),
    },
    {
      accessorKey: 'eventDate',
      id: 'eventDate',
      size: 140,
      label: () => translator?.translate('gap-finder.position-event.EventDate') ?? 'EventDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'price',
      id: 'price',
      size: 100,
      label: () => translator?.translate('gap-finder.position-event.Price') ?? 'Price',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'quantity',
      id: 'quantity',
      size: 100,
      label: () => translator?.translate('gap-finder.position-event.Quantity') ?? 'Quantity',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getPositionEventEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderPositionEvent>[] =>
  getPositionEventStandaloneColumns(properties).filter((c) => c.id !== 'position.status');
