/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type SapIntegrationSapPullRecord } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getSapPullRecordStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<SapIntegrationSapPullRecord>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('sap-integration.sap-pull-record.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'businessObjectCode',
      id: 'businessObjectCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-pull-record.BusinessObjectCode') ??
        'BusinessObjectCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sapKey',
      id: 'sapKey',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('sap-integration.sap-pull-record.SapKey') ?? 'SapKey',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'payload',
      id: 'payload',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('sap-integration.sap-pull-record.Payload') ?? 'Payload',
      sortable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () => translator?.translate('sap-integration.sap-pull-record.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['PENDING', 'PROCESSED', 'FAILED'],
        i18nPrefix: 'sap-integration.sap-pull-record.Status',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'sap-integration.sap-pull-record.Status' },
        }),
    },
    {
      accessorKey: 'attempts',
      id: 'attempts',
      size: 100,
      label: () => translator?.translate('sap-integration.sap-pull-record.Attempts') ?? 'Attempts',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'errorMessage',
      id: 'errorMessage',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('sap-integration.sap-pull-record.ErrorMessage') ?? 'ErrorMessage',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'processedAt',
      id: 'processedAt',
      size: 165,
      label: () =>
        translator?.translate('sap-integration.sap-pull-record.ProcessedAt') ?? 'ProcessedAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
  ];
};
