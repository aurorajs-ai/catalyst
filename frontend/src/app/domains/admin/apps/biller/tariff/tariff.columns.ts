/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BooleanCell, DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerTariff } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getTariffStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerTariff>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.tariff.RowId') ?? 'RowId',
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
      label: () => translator?.translate('biller.tariff.Code') ?? 'Code',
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
      label: () => translator?.translate('biller.tariff.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'feeAmount',
      id: 'feeAmount',
      size: 100,
      label: () => translator?.translate('biller.tariff.FeeAmount') ?? 'FeeAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'feeMode',
      id: 'feeMode',
      size: 120,
      label: () => translator?.translate('biller.tariff.FeeMode') ?? 'FeeMode',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.tariff.FeeMode' } }),
    },
    {
      accessorKey: 'validFrom',
      id: 'validFrom',
      size: 140,
      label: () => translator?.translate('biller.tariff.ValidFrom') ?? 'ValidFrom',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'validTo',
      id: 'validTo',
      size: 140,
      label: () => translator?.translate('biller.tariff.ValidTo') ?? 'ValidTo',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('biller.tariff.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
