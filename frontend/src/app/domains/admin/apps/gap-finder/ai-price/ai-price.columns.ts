/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderAiPrice } from '@src/src/app/aurora.types';

export const getAiPriceStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderAiPrice>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-price.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'provider',
      id: 'provider',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ai-price.Provider') ?? 'Provider',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'model',
      id: 'model',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.ai-price.Model') ?? 'Model',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'inputPerMtok',
      id: 'inputPerMtok',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-price.InputPerMtok') ?? 'InputPerMtok',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'outputPerMtok',
      id: 'outputPerMtok',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-price.OutputPerMtok') ?? 'OutputPerMtok',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'cachedPerMtok',
      id: 'cachedPerMtok',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-price.CachedPerMtok') ?? 'CachedPerMtok',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'validFrom',
      id: 'validFrom',
      size: 140,
      label: () => translator?.translate('gap-finder.ai-price.ValidFrom') ?? 'ValidFrom',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
