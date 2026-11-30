/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { resolveI18nValue, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type FixtureStatefulItem } from '@src/src/app/aurora.types';

export const getStatefulItemStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<FixtureStatefulItem>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('fixture.stateful-item.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('fixture.stateful-item.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'channel',
      id: 'channel',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('fixture.stateful-item.Channel') ?? 'Channel',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      // #region customizations
      // Name in the active language; sorted by the state order because a per-locale jsonb
      // has no text order, and neither searched nor filtered (the server cannot iLike it).
      accessorFn: (row) =>
        resolveI18nValue(
          row.state?.nameI18n as Record<string, string> | undefined,
          translator?.getActiveLang(),
          row.state?.translatedLocales,
        ),
      id: 'state.sort',
      // #endregion
      size: 220,
      minSize: 140,
      relation: { association: 'state' },
      label: () =>
        translator?.translate('fixture.stateful-item.StateMachineState') ?? 'StateMachineState',
      sortable: true,
      searchable: false,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
