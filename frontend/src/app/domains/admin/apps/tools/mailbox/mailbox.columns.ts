/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { EnumCell, StatusBadgeCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsMailbox } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { MAILBOX_STATUS_COLORS, worseMailboxStatus } from './mailbox.status';

export const getMailboxStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsMailbox>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.mailbox.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    // One derived column instead of the two direction statuses: the list shows the WORSE of them
    // (the detail shows each). Derived, so the server cannot sort, filter or export by it.
    {
      accessorFn: (row) => worseMailboxStatus(row.inboundStatus, row.outboundStatus),
      id: 'status',
      size: 160,
      enableSorting: false,
      label: () => translator?.translate('tools.mailbox.Status') ?? 'Status',
      header: () => translator?.translate('tools.mailbox.Status') ?? 'Status',
      cell: () =>
        flexRenderComponent(StatusBadgeCell, {
          inputs: { colors: MAILBOX_STATUS_COLORS, prefix: 'tools.mailbox.Status' },
        }),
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
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'senderName',
      id: 'senderName',
      size: 200,
      label: () => translator?.translate('tools.mailbox.SenderName') ?? 'SenderName',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'inboundProvider',
      id: 'inboundProvider',
      size: 190,
      label: () => translator?.translate('tools.mailbox.InboundProvider') ?? 'InboundProvider',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['GOOGLE', 'IMAP', 'MICROSOFT_365'],
        i18nPrefix: 'tools.mailbox.InboundProvider',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'tools.mailbox.InboundProvider' } }),
    },
    {
      accessorKey: 'outboundProvider',
      id: 'outboundProvider',
      size: 190,
      label: () => translator?.translate('tools.mailbox.OutboundProvider') ?? 'OutboundProvider',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['GOOGLE', 'MICROSOFT_365', 'SMTP'],
        i18nPrefix: 'tools.mailbox.OutboundProvider',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'tools.mailbox.OutboundProvider' } }),
    },
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.mailbox.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
