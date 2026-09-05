/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BooleanCell, DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerRemittance } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getRemittanceStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerRemittance>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.remittance.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.billingRun?.period ?? '',
      id: 'billingRun.period',
      size: 220,
      minSize: 140,
      relation: { association: 'billingRun' },
      label: () => translator?.translate('biller.remittance.BillingRun') ?? 'BillingRun',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'period',
      id: 'period',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('biller.remittance.Period') ?? 'Period',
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
      label: () => translator?.translate('biller.remittance.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.remittance.Status' } }),
    },
    {
      accessorKey: 'isPartial',
      id: 'isPartial',
      size: 100,
      label: () => translator?.translate('biller.remittance.IsPartial') ?? 'IsPartial',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'invoiceCount',
      id: 'invoiceCount',
      size: 100,
      label: () => translator?.translate('biller.remittance.InvoiceCount') ?? 'InvoiceCount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'totalAmount',
      id: 'totalAmount',
      size: 100,
      label: () => translator?.translate('biller.remittance.TotalAmount') ?? 'TotalAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'generatedAt',
      id: 'generatedAt',
      size: 165,
      label: () => translator?.translate('biller.remittance.GeneratedAt') ?? 'GeneratedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
  ];
};
