/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsProcedure } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

// #region AI customizations — status badge helpers

/**
 * Returns an inline-HTML badge string for a boolean flag.
 * Used for isActive, isExecuted, isUpdated in table cells (rendered via [innerHTML]).
 */
function boolBadge(
  value: boolean,
  trueLabel: string,
  falseLabel: string,
  trueVariant: 'green' | 'destructive' | 'blue',
): string {
  const colorMap: Record<string, string> = {
    green: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    destructive: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  };
  const offClass = 'bg-secondary text-secondary-foreground';
  const cls = value ? colorMap[trueVariant] : offClass;
  const label = value ? trueLabel : falseLabel;
  return `<span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}">${label}</span>`;
}

// #endregion

export const getProcedureStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsProcedure>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'name',
      id: 'name',
      size: 280,
      minSize: 160,
      label: () => translator?.translate('tools.procedure.Name') ?? 'Name',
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
      size: 110,
      label: () => translator?.translate('tools.procedure.Type') ?? 'Type',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['FUNCTION', 'PROCEDURE', 'TRIGGER'],
        i18nPrefix: 'tools.procedure.Type',
      },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'version',
      id: 'version',
      size: 90,
      label: () => translator?.translate('tools.procedure.Version') ?? 'Version',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<number>() ?? ''}`,
    },
    // #region AI customizations — status badge columns
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('tools.procedure.IsActive') ?? 'Active',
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
      label: () => translator?.translate('tools.procedure.IsExecuted') ?? 'Executed',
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
    {
      accessorKey: 'isUpdated',
      id: 'isUpdated',
      size: 100,
      label: () => translator?.translate('tools.procedure.IsUpdated') ?? 'Drift',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: (info) =>
        boolBadge(
          info.getValue<boolean>(),
          translator?.translate('tools.procedure.badges.Drift') ?? 'Drift',
          translator?.translate('tools.procedure.badges.Clean') ?? 'Clean',
          'destructive',
        ),
    },
    // #endregion
    {
      accessorKey: 'executedAt',
      id: 'executedAt',
      size: 165,
      label: () => translator?.translate('tools.procedure.ExecutedAt') ?? 'Executed At',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'checkedAt',
      id: 'checkedAt',
      size: 165,
      label: () => translator?.translate('tools.procedure.CheckedAt') ?? 'Checked At',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 110,
      label: () => translator?.translate('tools.procedure.RowId') ?? 'Row ID',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
