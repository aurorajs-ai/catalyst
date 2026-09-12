/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerBillingRun } from '@src/src/app/aurora.types';
import { flexRenderComponent, type CellContext } from '@tanstack/angular-table';

/**
 * Renders '—' only when the relation object itself is missing (a dangling FK, or — same visible
 * effect — a relation the query never asked for); a resolved relation with a legitimately empty
 * field still renders empty. Module-local: `@aurora/components/data-table/cells/` hosts Angular
 * flexRender components with stories (BooleanCell, DateCell, EnumCell), not plain cell functions,
 * so a shared extraction does not fit that directory's established shape (T-4.3).
 */
const relationCell =
  <K extends keyof BillerBillingRun>(relation: K) =>
  (info: CellContext<BillerBillingRun, unknown>) =>
    info.row.original[relation] == null ? '—' : (info.getValue<string>() ?? '');

export const getBillingRunStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerBillingRun>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.billing-run.RowId') ?? 'RowId',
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
      label: () => translator?.translate('biller.billing-run.Period') ?? 'Period',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'cycle',
      id: 'cycle',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('biller.billing-run.Cycle') ?? 'Cycle',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'state',
      id: 'state',
      size: 120,
      label: () => translator?.translate('biller.billing-run.State') ?? 'State',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.billing-run.State' } }),
    },
    {
      accessorFn: (row) => row.launchedByAccount?.email ?? '',
      id: 'launchedByAccount.email',
      size: 220,
      minSize: 140,
      relation: { association: 'launchedByAccount' },
      label: () => translator?.translate('biller.billing-run.Account') ?? 'Account',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: relationCell('launchedByAccount'),
    },
    {
      accessorKey: 'customersTotal',
      id: 'customersTotal',
      size: 100,
      label: () => translator?.translate('biller.billing-run.CustomersTotal') ?? 'CustomersTotal',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'customersOk',
      id: 'customersOk',
      size: 100,
      label: () => translator?.translate('biller.billing-run.CustomersOk') ?? 'CustomersOk',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'customersFailed',
      id: 'customersFailed',
      size: 100,
      label: () => translator?.translate('biller.billing-run.CustomersFailed') ?? 'CustomersFailed',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'invoicesCreated',
      id: 'invoicesCreated',
      size: 100,
      label: () => translator?.translate('biller.billing-run.InvoicesCreated') ?? 'InvoicesCreated',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'parameters',
      id: 'parameters',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('biller.billing-run.Parameters') ?? 'Parameters',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'failureReason',
      id: 'failureReason',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('biller.billing-run.FailureReason') ?? 'FailureReason',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'startedAt',
      id: 'startedAt',
      size: 165,
      label: () => translator?.translate('biller.billing-run.StartedAt') ?? 'StartedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'finishedAt',
      id: 'finishedAt',
      size: 165,
      label: () => translator?.translate('biller.billing-run.FinishedAt') ?? 'FinishedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'cancelledAt',
      id: 'cancelledAt',
      size: 165,
      label: () => translator?.translate('biller.billing-run.CancelledAt') ?? 'CancelledAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
  ];
};
