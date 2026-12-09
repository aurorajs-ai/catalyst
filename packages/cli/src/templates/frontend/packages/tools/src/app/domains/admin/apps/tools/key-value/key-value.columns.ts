/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { ToolsKeyValueTypeEnum, type ToolsKeyValue } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getKeyValueStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsKeyValue>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.key-value.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'key',
      id: 'key',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.key-value.Key') ?? 'Key',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'type',
      id: 'type',
      size: 120,
      label: () => translator?.translate('tools.key-value.Type') ?? 'Type',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: [
          'ARRAY',
          'BOOLEAN',
          'DATE',
          'NUMBER',
          'OBJECT',
          'SECRET',
          'STRING',
          'TIME',
          'TIMESTAMP',
        ],
        i18nPrefix: 'tools.key-value.Type',
      },
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'tools.key-value.Type' } }),
    },
    {
      accessorKey: 'value',
      id: 'value',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.key-value.Value') ?? 'Value',
      // SECRET rows must not leak ciphertext through sort, search, or export:
      // any row in the column could be a secret, so per-row exceptions are not
      // expressible at column level — disable the ops for the whole column.
      sortable: false,
      searchable: false,
      filterable: true,
      filter: { type: 'text' },
      exportable: false,
      cell: (info) =>
        info.row.original.type === ToolsKeyValueTypeEnum.SECRET
          ? '••••••••'
          : `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isCached',
      id: 'isCached',
      size: 150,
      label: () => translator?.translate('tools.key-value.IsCached') ?? 'IsCached',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('tools.key-value.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'description',
      id: 'description',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.key-value.Description') ?? 'Description',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
