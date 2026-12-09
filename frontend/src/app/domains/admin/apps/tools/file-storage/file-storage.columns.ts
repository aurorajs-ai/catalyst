/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsFileStorage } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getFileStorageStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsFileStorage>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.file-storage.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.file-storage.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'provider',
      id: 'provider',
      size: 120,
      label: () => translator?.translate('tools.file-storage.Provider') ?? 'Provider',
      sortable: true,
      filterable: true,
      filter: { type: 'enum', options: ['SFTP'], i18nPrefix: 'tools.file-storage.Provider' },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'tools.file-storage.Provider' } }),
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () => translator?.translate('tools.file-storage.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['CONFIGURED', 'CONNECTION_ERROR', 'VERIFIED'],
        i18nPrefix: 'tools.file-storage.Status',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'tools.file-storage.Status' } }),
    },
  ];
};
