/**
 * @aurora-catalyst-generated
 * @source cliter/tools/mailbox.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsMailbox } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { worseMailboxStatus } from './mailbox.status';

export const getMailboxStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsMailbox>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.mailbox.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.mailbox.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'address',
      id: 'address',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.mailbox.Address') ?? 'Address',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'inboundProvider',
      id: 'inboundProvider',
      size: 120,
      label: () => translator?.translate('tools.mailbox.InboundProvider') ?? 'InboundProvider',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'tools.mailbox.InboundProvider' } }),
    },
    {
      accessorKey: 'outboundProvider',
      id: 'outboundProvider',
      size: 120,
      label: () => translator?.translate('tools.mailbox.OutboundProvider') ?? 'OutboundProvider',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'tools.mailbox.OutboundProvider' } }),
    },
    // One derived column instead of the two direction statuses: the list shows the WORSE of them
    // (the detail shows each). Derived, so the server cannot sort, filter or export by it.
    {
      accessorFn: (row) => worseMailboxStatus(row.inboundStatus, row.outboundStatus),
      id: 'status',
      size: 120,
      enableSorting: false,
      label: () => translator?.translate('tools.mailbox.Status') ?? 'Status',
      header: () => translator?.translate('tools.mailbox.Status') ?? 'Status',
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'tools.mailbox.Status' } }),
    },
  ];
};
