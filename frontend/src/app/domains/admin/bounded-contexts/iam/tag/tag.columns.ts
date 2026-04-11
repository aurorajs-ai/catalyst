/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { type GridColumnDef, SortButtonComponent } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import type { IamTag } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getTagBaseColumns = (properties?: {
  translator?: TranslocoService;
}): GridColumnDef<IamTag>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      label: translator?.translate('iam.tag.RowId') ?? 'RowId',
      filterable: true,
      exportable: true,
      header: () =>
        flexRenderComponent(SortButtonComponent, {
          inputs: { label: translator?.translate('iam.tag.RowId') ?? 'RowId' },
        }),
      cell: (info) => `${info.getValue<string>()}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      label: translator?.translate('iam.tag.Name') ?? 'Name',
      searchable: true,
      filterable: true,
      exportable: true,
      header: () =>
        flexRenderComponent(SortButtonComponent, {
          inputs: { label: translator?.translate('iam.tag.Name') ?? 'Name' },
        }),
      cell: (info) => `${info.getValue<string>()}`,
    },
  ];
};
