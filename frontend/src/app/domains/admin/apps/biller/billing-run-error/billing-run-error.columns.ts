/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BooleanCell, DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerBillingRunError } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getBillingRunErrorStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerBillingRunError>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.billing-run-error.RowId') ?? 'RowId',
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
      label: () => translator?.translate('biller.billing-run-error.BillingRun') ?? 'BillingRun',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'stage',
      id: 'stage',
      size: 120,
      label: () => translator?.translate('biller.billing-run-error.Stage') ?? 'Stage',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.billing-run-error.Stage' } }),
    },
    {
      accessorFn: (row) => row.customer?.code ?? '',
      id: 'customer.code',
      size: 220,
      minSize: 140,
      relation: { association: 'customer' },
      label: () => translator?.translate('biller.billing-run-error.Customer') ?? 'Customer',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'jobId',
      id: 'jobId',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('biller.billing-run-error.JobId') ?? 'JobId',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'attempts',
      id: 'attempts',
      size: 100,
      label: () => translator?.translate('biller.billing-run-error.Attempts') ?? 'Attempts',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'error',
      id: 'error',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('biller.billing-run-error.Error') ?? 'Error',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'recordedAt',
      id: 'recordedAt',
      size: 165,
      label: () => translator?.translate('biller.billing-run-error.RecordedAt') ?? 'RecordedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'retriedAt',
      id: 'retriedAt',
      size: 165,
      label: () => translator?.translate('biller.billing-run-error.RetriedAt') ?? 'RetriedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'isResolved',
      id: 'isResolved',
      size: 100,
      label: () => translator?.translate('biller.billing-run-error.IsResolved') ?? 'IsResolved',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
