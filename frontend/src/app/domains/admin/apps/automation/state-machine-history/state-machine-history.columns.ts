/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { BooleanCell, resolveI18nValue, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationStateMachineHistory } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getStateMachineHistoryStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationStateMachineHistory>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('automation.state-machine-history.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.machine?.label ?? '',
      id: 'machine.label',
      size: 220,
      minSize: 140,
      relation: { association: 'machine' },
      label: () =>
        translator?.translate('automation.state-machine-history.StateMachineMachine') ??
        'StateMachineMachine',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'machineId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      // #region customizations
      // Name in the active language; sorted by the state order because a per-locale jsonb
      // has no text order, and neither searched nor filtered (the server cannot iLike it).
      accessorFn: (row) =>
        resolveI18nValue(
          row.fromState?.nameI18n as Record<string, string> | undefined,
          translator?.getActiveLang(),
          row.fromState?.translatedLocales,
        ),
      id: 'fromState.sort',
      // #endregion
      size: 220,
      minSize: 140,
      relation: { association: 'fromState' },
      label: () =>
        translator?.translate('automation.state-machine-history.StateMachineState') ??
        'StateMachineState',
      sortable: true,
      searchable: false,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      // #region customizations
      // Name in the active language; sorted by the state order because a per-locale jsonb
      // has no text order, and neither searched nor filtered (the server cannot iLike it).
      accessorFn: (row) =>
        resolveI18nValue(
          row.toState?.nameI18n as Record<string, string> | undefined,
          translator?.getActiveLang(),
          row.toState?.translatedLocales,
        ),
      id: 'toState.sort',
      // #endregion
      size: 220,
      minSize: 140,
      relation: { association: 'toState' },
      label: () =>
        translator?.translate('automation.state-machine-history.StateMachineState') ??
        'StateMachineState',
      sortable: true,
      searchable: false,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isAutomatic',
      id: 'isAutomatic',
      size: 100,
      label: () =>
        translator?.translate('automation.state-machine-history.IsAutomatic') ?? 'IsAutomatic',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
