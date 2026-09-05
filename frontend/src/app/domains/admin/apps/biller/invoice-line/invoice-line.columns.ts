/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerInvoiceLine } from '@src/src/app/aurora.types';

export const getInvoiceLineStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerInvoiceLine>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.invoice-line.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.invoice?.number ?? '',
      id: 'invoice.number',
      size: 220,
      minSize: 140,
      relation: { association: 'invoice' },
      label: () => translator?.translate('biller.invoice-line.Invoice') ?? 'Invoice',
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
      label: () => translator?.translate('biller.invoice-line.Concept') ?? 'Concept',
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
      label: () => translator?.translate('biller.invoice-line.Device') ?? 'Device',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'deviceCount',
      id: 'deviceCount',
      size: 100,
      label: () => translator?.translate('biller.invoice-line.DeviceCount') ?? 'DeviceCount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'quantity',
      id: 'quantity',
      size: 100,
      label: () => translator?.translate('biller.invoice-line.Quantity') ?? 'Quantity',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'netAmount',
      id: 'netAmount',
      size: 100,
      label: () => translator?.translate('biller.invoice-line.NetAmount') ?? 'NetAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'taxRate',
      id: 'taxRate',
      size: 100,
      label: () => translator?.translate('biller.invoice-line.TaxRate') ?? 'TaxRate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'grossAmount',
      id: 'grossAmount',
      size: 100,
      label: () => translator?.translate('biller.invoice-line.GrossAmount') ?? 'GrossAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sourceRef',
      id: 'sourceRef',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('biller.invoice-line.SourceRef') ?? 'SourceRef',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sort',
      id: 'sort',
      size: 100,
      label: () => translator?.translate('biller.invoice-line.Sort') ?? 'Sort',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
