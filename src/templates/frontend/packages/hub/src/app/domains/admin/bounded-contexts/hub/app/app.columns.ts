/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type HubApp } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getAppStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<HubApp>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('hub.app.RowId') ?? 'RowId',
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
      label: () => translator?.translate('hub.app.Code') ?? 'Code',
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
      label: () => translator?.translate('hub.app.Name') ?? 'Name',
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
      label: () => translator?.translate('hub.app.Description') ?? 'Description',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'url',
      id: 'url',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('hub.app.Url') ?? 'Url',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'icon',
      id: 'icon',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('hub.app.Icon') ?? 'Icon',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'color',
      id: 'color',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('hub.app.Color') ?? 'Color',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sort',
      id: 'sort',
      size: 100,
      label: () => translator?.translate('hub.app.Sort') ?? 'Sort',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      // MANUALLY MAINTAINED: accessorFn to handle nullable one-to-one (avoidConstraint).
      // accessorKey with dot-path breaks when application is null (TanStack nested accessor bug).
      accessorFn: (row) => row.application?.name ?? '',
      id: 'application.name',
      size: 220,
      minSize: 140,
      relation: { association: 'application' },
      label: () => translator?.translate('hub.app.Application') ?? 'Application',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('hub.app.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
