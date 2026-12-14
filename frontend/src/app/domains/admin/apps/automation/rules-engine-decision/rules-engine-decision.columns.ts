/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationRulesEngineDecision } from '@src/src/app/aurora.types';

export const getRulesEngineDecisionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationRulesEngineDecision>[] => {
  const { translator = null } = properties ?? {};

  return [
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
      accessorFn: (row) => row.account?.email ?? '',
      id: 'account.email',
      size: 220,
      minSize: 140,
      relation: { association: 'account' },
      label: () =>
        translator?.translate('automation.rules-engine-decision.AccountId') ?? 'AccountId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'accountId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
