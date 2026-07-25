/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderStudyRun } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getStudyRunStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderStudyRun>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.study-run.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'ticker',
      id: 'ticker',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.study-run.Ticker') ?? 'Ticker',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'origin',
      id: 'origin',
      size: 120,
      label: () => translator?.translate('gap-finder.study-run.Origin') ?? 'Origin',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.study-run.Origin' } }),
    },
    {
      accessorKey: 'note',
      id: 'note',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.study-run.Note') ?? 'Note',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () => translator?.translate('gap-finder.study-run.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.study-run.Status' } }),
    },
    {
      accessorKey: 'currentStep',
      id: 'currentStep',
      size: 120,
      label: () => translator?.translate('gap-finder.study-run.CurrentStep') ?? 'CurrentStep',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.study-run.CurrentStep' } }),
    },
    {
      accessorFn: (row) => row.study?.studyDate ?? '',
      id: 'study.studyDate',
      size: 220,
      minSize: 140,
      relation: { association: 'study' },
      label: () => translator?.translate('gap-finder.study-run.Study') ?? 'Study',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'error',
      id: 'error',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.study-run.Error') ?? 'Error',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'startedAt',
      id: 'startedAt',
      size: 140,
      label: () => translator?.translate('gap-finder.study-run.StartedAt') ?? 'StartedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'finishedAt',
      id: 'finishedAt',
      size: 140,
      label: () => translator?.translate('gap-finder.study-run.FinishedAt') ?? 'FinishedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
