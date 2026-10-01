/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationRulesEngineDestinationCode } from '@src/src/app/aurora.types';

export const getRulesEngineDestinationCodeStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationRulesEngineDestinationCode>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('automation.rules-engine-destination-code.RowId') ?? 'RowId',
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
      label: () => translator?.translate('automation.rules-engine-destination-code.Code') ?? 'Code',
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
      label: () => translator?.translate('automation.rules-engine-destination-code.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.mailboxes ?? [])
          .map((mailbox) => mailbox?.name)
          .filter(Boolean)
          .join(', '),
      id: 'mailboxes.name',
      size: 220,
      minSize: 140,
      relation: { association: 'mailboxes' },
      label: () =>
        translator?.translate('automation.rules-engine-destination-code.Mailboxes') ?? 'Mailboxes',
      header: () =>
        translator?.translate('automation.rules-engine-destination-code.Mailboxes') ?? 'Mailboxes',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
