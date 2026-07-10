/**
 * Column subset for the evolution company selector (design.md Decision 3, calqued 1:1 from
 * `report-selector.columns.ts`). Ticker + name — the two fields an analyst scans to find a company.
 * Unlike `report-selector.columns.ts` (whose rows are `GapFinderStudy` and reach `company.ticker`
 * via a RELATION), this table's rows ARE `GapFinderCompany` already — plain `accessorKey`, no
 * `relation`/`getRelationsNode` needed.
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderCompany } from '@src/src/app/aurora.types';

export const getEvolutionSelectorColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderCompany>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'ticker',
      id: 'ticker',
      size: 160,
      label: () => translator?.translate('gap-finder.company.Ticker') ?? 'Ticker',
      sortable: true,
      searchable: true,
      filterable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 320,
      minSize: 160,
      label: () => translator?.translate('gap-finder.company.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
