/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerCharge } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getChargeStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerCharge>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.charge.RowId') ?? 'RowId',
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
      label: () => translator?.translate('biller.charge.Customer') ?? 'Customer',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.device?.code ?? '',
      id: 'device.code',
      size: 220,
      minSize: 140,
      relation: { association: 'device' },
      label: () => translator?.translate('biller.charge.Device') ?? 'Device',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'concept',
      id: 'concept',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('biller.charge.Concept') ?? 'Concept',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'amount',
      id: 'amount',
      size: 100,
      label: () => translator?.translate('biller.charge.Amount') ?? 'Amount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'chargedAt',
      id: 'chargedAt',
      size: 140,
      label: () => translator?.translate('biller.charge.ChargedAt') ?? 'ChargedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'billedAt',
      id: 'billedAt',
      size: 165,
      label: () => translator?.translate('biller.charge.BilledAt') ?? 'BilledAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorFn: (row) => row.billedByBillingRun?.period ?? '',
      id: 'billedByBillingRun.period',
      size: 220,
      minSize: 140,
      relation: { association: 'billedByBillingRun' },
      label: () => translator?.translate('biller.charge.BillingRun') ?? 'BillingRun',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
