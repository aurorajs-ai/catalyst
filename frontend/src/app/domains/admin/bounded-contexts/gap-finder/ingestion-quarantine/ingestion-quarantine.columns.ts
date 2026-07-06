/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderIngestionQuarantine } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getIngestionQuarantineStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderIngestionQuarantine>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.ingestion-quarantine.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'source',
      id: 'source',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ingestion-quarantine.Source') ?? 'Source',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'payload',
      id: 'payload',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ingestion-quarantine.Payload') ?? 'Payload',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'ruleViolated',
      id: 'ruleViolated',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('gap-finder.ingestion-quarantine.RuleViolated') ?? 'RuleViolated',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isResolved',
      id: 'isResolved',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.ingestion-quarantine.IsResolved') ?? 'IsResolved',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
