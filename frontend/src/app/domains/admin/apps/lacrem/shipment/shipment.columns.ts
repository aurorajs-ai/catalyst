/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type LacremShipment } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { ShipmentStatusBadge } from './features/shipment-status-badge.component';

export const getShipmentStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<LacremShipment>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('lacrem.shipment.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'executedAt',
      id: 'executedAt',
      size: 190,
      label: () => translator?.translate('lacrem.shipment.ExecutedAt') ?? 'ExecutedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () => translator?.translate('lacrem.shipment.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) =>
        flexRenderComponent(ShipmentStatusBadge, {
          inputs: { status: info.getValue<string>() },
        }),
    },
    {
      accessorKey: 'attemptNumber',
      id: 'attemptNumber',
      size: 100,
      label: () => translator?.translate('lacrem.shipment.AttemptNumber') ?? 'AttemptNumber',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'response',
      id: 'response',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('lacrem.shipment.Response') ?? 'Response',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
