/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerService } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getServiceStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerService>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.service.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'requestId',
      id: 'requestId',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('biller.service.RequestId') ?? 'RequestId',
      sortable: true,
      searchable: true,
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
      label: () => translator?.translate('biller.service.Customer') ?? 'Customer',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'deviceCode',
      id: 'deviceCode',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('biller.service.DeviceCode') ?? 'DeviceCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'serviceType',
      id: 'serviceType',
      size: 120,
      label: () => translator?.translate('biller.service.ServiceType') ?? 'ServiceType',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.service.ServiceType' } }),
    },
    {
      accessorKey: 'occurredAt',
      id: 'occurredAt',
      size: 165,
      label: () => translator?.translate('biller.service.OccurredAt') ?? 'OccurredAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'amount',
      id: 'amount',
      size: 100,
      label: () => translator?.translate('biller.service.Amount') ?? 'Amount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'discountAmount',
      id: 'discountAmount',
      size: 100,
      label: () => translator?.translate('biller.service.DiscountAmount') ?? 'DiscountAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
