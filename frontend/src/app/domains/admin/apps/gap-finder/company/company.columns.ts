/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderCompany } from '@src/src/app/aurora.types';

export const getCompanyStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderCompany>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.company.RowId') ?? 'RowId',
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
      label: () => translator?.translate('gap-finder.company.Ticker') ?? 'Ticker',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.company.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sector',
      id: 'sector',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.company.Sector') ?? 'Sector',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'industry',
      id: 'industry',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.company.Industry') ?? 'Industry',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'country',
      id: 'country',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.company.Country') ?? 'Country',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'cik',
      id: 'cik',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.company.Cik') ?? 'Cik',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isin',
      id: 'isin',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.company.Isin') ?? 'Isin',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'fiscalYearEnd',
      id: 'fiscalYearEnd',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.company.FiscalYearEnd') ?? 'FiscalYearEnd',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'reportingCurrency',
      id: 'reportingCurrency',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('gap-finder.company.ReportingCurrency') ?? 'ReportingCurrency',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
