/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerBillingRunStage } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getBillingRunStageStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerBillingRunStage>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.billing-run-stage.RowId') ?? 'RowId',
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
      label: () => translator?.translate('biller.billing-run-stage.BillingRun') ?? 'BillingRun',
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
      label: () => translator?.translate('biller.billing-run-stage.Stage') ?? 'Stage',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.billing-run-stage.Stage' } }),
    },
    {
      accessorKey: 'jobsTotal',
      id: 'jobsTotal',
      size: 100,
      label: () => translator?.translate('biller.billing-run-stage.JobsTotal') ?? 'JobsTotal',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'jobsCompleted',
      id: 'jobsCompleted',
      size: 100,
      label: () =>
        translator?.translate('biller.billing-run-stage.JobsCompleted') ?? 'JobsCompleted',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'jobsFailed',
      id: 'jobsFailed',
      size: 100,
      label: () => translator?.translate('biller.billing-run-stage.JobsFailed') ?? 'JobsFailed',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'jobsPending',
      id: 'jobsPending',
      size: 100,
      label: () => translator?.translate('biller.billing-run-stage.JobsPending') ?? 'JobsPending',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'startedAt',
      id: 'startedAt',
      size: 165,
      label: () => translator?.translate('biller.billing-run-stage.StartedAt') ?? 'StartedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'finishedAt',
      id: 'finishedAt',
      size: 165,
      label: () => translator?.translate('biller.billing-run-stage.FinishedAt') ?? 'FinishedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
  ];
};
