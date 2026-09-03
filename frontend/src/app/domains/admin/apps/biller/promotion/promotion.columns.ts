/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BooleanCell, DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BillerPromotion } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getPromotionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BillerPromotion>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('biller.promotion.RowId') ?? 'RowId',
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
      label: () => translator?.translate('biller.promotion.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.device?.code ?? '',
      id: 'device.code',
      size: 220,
      minSize: 140,
      relation: { association: 'device' },
      label: () => translator?.translate('biller.promotion.Device') ?? 'Device',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'description',
      id: 'description',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('biller.promotion.Description') ?? 'Description',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'scope',
      id: 'scope',
      size: 120,
      label: () => translator?.translate('biller.promotion.Scope') ?? 'Scope',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.promotion.Scope' } }),
    },
    {
      accessorKey: 'ruleType',
      id: 'ruleType',
      size: 120,
      label: () => translator?.translate('biller.promotion.RuleType') ?? 'RuleType',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'biller.promotion.RuleType' } }),
    },
    {
      accessorKey: 'ruleValue',
      id: 'ruleValue',
      size: 100,
      label: () => translator?.translate('biller.promotion.RuleValue') ?? 'RuleValue',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'startsAt',
      id: 'startsAt',
      size: 165,
      label: () => translator?.translate('biller.promotion.StartsAt') ?? 'StartsAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'endsAt',
      id: 'endsAt',
      size: 165,
      label: () => translator?.translate('biller.promotion.EndsAt') ?? 'EndsAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('biller.promotion.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
