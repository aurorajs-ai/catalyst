/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type IamRole } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getRoleStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<IamRole>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      label: () => translator?.translate('iam.role.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      label: () => translator?.translate('iam.role.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'defaultRedirection',
      id: 'defaultRedirection',
      label: () => translator?.translate('iam.role.DefaultRedirection') ?? 'DefaultRedirection',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'hasHiddenVerticalNavigation',
      id: 'hasHiddenVerticalNavigation',
      label: () =>
        translator?.translate('iam.role.HasHiddenVerticalNavigation') ??
        'HasHiddenVerticalNavigation',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'isMaster',
      id: 'isMaster',
      label: () => translator?.translate('iam.role.IsMaster') ?? 'IsMaster',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
