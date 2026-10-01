/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/stateful-item.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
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
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.state?.name ?? '',
      id: 'state.name',
      size: 220,
      minSize: 140,
      relation: { association: 'state' },
      label: () =>
        translator?.translate('fixture.stateful-item.StateMachineState') ?? 'StateMachineState',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
