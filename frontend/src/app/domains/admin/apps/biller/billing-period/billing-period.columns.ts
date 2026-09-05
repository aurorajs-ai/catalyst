/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerBillingPeriod } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getBillingPeriodStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerBillingPeriod>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.billing-period.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'period',
      id: 'period',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('biller.billing-period.Period') ?? 'Period',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.currentBillingRun?.period ?? '',
      id: 'currentBillingRun.period',
      size: 220,
      minSize: 140,
      relation: { association: 'currentBillingRun' },
      label: () => translator?.translate('biller.billing-period.BillingRun') ?? 'BillingRun',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'billedAt',
      id: 'billedAt',
      size: 165,
      label: () => translator?.translate('biller.billing-period.BilledAt') ?? 'BilledAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
  ];
};
