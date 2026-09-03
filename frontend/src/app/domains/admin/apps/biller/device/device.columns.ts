/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerDevice } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getDeviceStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerDevice>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.device.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.customer?.code ?? '',
      id: 'customer.code',
      size: 220,
      minSize: 140,
      relation: { association: 'customer' },
      label: () => translator?.translate('biller.device.Customer') ?? 'Customer',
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
      label: () => translator?.translate('biller.device.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.tariff?.name ?? '',
      id: 'tariff.name',
      size: 220,
      minSize: 140,
      relation: { association: 'tariff' },
      label: () => translator?.translate('biller.device.Tariff') ?? 'Tariff',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'feeMode',
      id: 'feeMode',
      size: 120,
      label: () => translator?.translate('biller.device.FeeMode') ?? 'FeeMode',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.device.FeeMode' } }),
    },
    {
      accessorKey: 'serialNumber',
      id: 'serialNumber',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('biller.device.SerialNumber') ?? 'SerialNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'licensePlate',
      id: 'licensePlate',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('biller.device.LicensePlate') ?? 'LicensePlate',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () => translator?.translate('biller.device.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.device.Status' } }),
    },
    {
      accessorKey: 'deliveredAt',
      id: 'deliveredAt',
      size: 165,
      label: () => translator?.translate('biller.device.DeliveredAt') ?? 'DeliveredAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'deregisteredAt',
      id: 'deregisteredAt',
      size: 165,
      label: () => translator?.translate('biller.device.DeregisteredAt') ?? 'DeregisteredAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'payPerUseFrom',
      id: 'payPerUseFrom',
      size: 140,
      label: () => translator?.translate('biller.device.PayPerUseFrom') ?? 'PayPerUseFrom',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'payPerUseTo',
      id: 'payPerUseTo',
      size: 140,
      label: () => translator?.translate('biller.device.PayPerUseTo') ?? 'PayPerUseTo',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
  ];
};
