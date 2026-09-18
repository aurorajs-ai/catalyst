/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { DateCell, StatusBadgeCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type LacremShipment } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { SHIPMENT_STATUS_COLORS } from './shipment.status-colors';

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
      size: 165,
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
      cell: () =>
        flexRenderComponent(StatusBadgeCell, {
          inputs: {
            colors: SHIPMENT_STATUS_COLORS,
            prefix: 'lacrem.shipment.Status',
          },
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
      accessorKey: 'payload',
      id: 'payload',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('lacrem.shipment.Payload') ?? 'Payload',
      sortable: true,
      searchable: true,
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
