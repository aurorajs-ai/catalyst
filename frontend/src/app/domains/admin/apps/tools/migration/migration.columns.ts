/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsMigration } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

// #region AI customizations — status badge helpers

/**
 * Returns an inline-HTML badge string for a boolean flag.
 * Used for isActive, isExecuted in table cells (rendered via [innerHTML]).
 * NO isUpdated — migration has no drift (D1).
 */
function boolBadge(
  value: boolean,
  trueLabel: string,
  falseLabel: string,
  trueVariant: 'green' | 'blue',
): string {
  const colorMap: Record<string, string> = {
    green: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  };
  const offClass = 'bg-secondary text-secondary-foreground';
  const cls = value ? colorMap[trueVariant] : offClass;
  const label = value ? trueLabel : falseLabel;
  return `<span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}">${label}</span>`;
}

// #endregion

export const getMigrationStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsMigration>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.migration.RowId') ?? 'RowId',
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
      label: () => translator?.translate('tools.migration.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    // #region AI customizations — status badge columns
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('tools.migration.IsActive') ?? 'Active',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: (info) =>
        boolBadge(
          info.getValue<boolean>(),
          translator?.translate('Yes') ?? 'Yes',
          translator?.translate('No') ?? 'No',
          'green',
        ),
    },
    {
      accessorKey: 'isExecuted',
      id: 'isExecuted',
      size: 110,
      label: () => translator?.translate('tools.migration.IsExecuted') ?? 'Executed',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: (info) =>
        boolBadge(
          info.getValue<boolean>(),
          translator?.translate('Yes') ?? 'Yes',
          translator?.translate('No') ?? 'No',
          'blue',
        ),
    },
    // #endregion
    {
      accessorKey: 'upScript',
      id: 'upScript',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.migration.UpScript') ?? 'UpScript',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'downScript',
      id: 'downScript',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.migration.DownScript') ?? 'DownScript',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'executionOrder',
      id: 'executionOrder',
      size: 100,
      label: () => translator?.translate('tools.migration.ExecutionOrder') ?? 'ExecutionOrder',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'executedAt',
      id: 'executedAt',
      size: 165,
      label: () => translator?.translate('tools.migration.ExecutedAt') ?? 'ExecutedAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
  ];
};
