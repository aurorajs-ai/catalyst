/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationRulesEngineDecision } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { matchedRuleNames } from './data-access/rules-engine-decision.derive';

export const getRulesEngineDecisionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationRulesEngineDecision>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      size: 165,
      label: () =>
        translator?.translate('automation.rules-engine-decision.CreatedAt') ?? 'CreatedAt',
      sortable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('automation.rules-engine-decision.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.entity?.label ?? '',
      id: 'entity.label',
      size: 220,
      minSize: 140,
      relation: { association: 'entity' },
      label: () => translator?.translate('automation.rules-engine-decision.EntityId') ?? 'EntityId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'entityId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'itemId',
      id: 'itemId',
      size: 300,
      label: () => translator?.translate('automation.rules-engine-decision.ItemId') ?? 'ItemId',
      filterable: true,
      // Not searchable: `itemId` is a uuid column and the search box compiles to `iLike`, which
      // Postgres rejects on uuid. The filter is rewritten to an exact match in the list.
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.account?.email ?? '',
      id: 'account.email',
      size: 220,
      minSize: 140,
      relation: { association: 'account' },
      label: () =>
        translator?.translate('automation.rules-engine-decision.AccountId') ?? 'AccountId',
      searchable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => matchedRuleNames(row.rules).join(', '),
      id: 'matchedRules',
      size: 280,
      minSize: 160,
      label: () =>
        translator?.translate('automation.rules-engine-decision.MatchedRules') ?? 'MatchedRules',
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
