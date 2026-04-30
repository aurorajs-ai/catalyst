/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { type GridColumnDef, SortButtonComponent } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import type { IamTag } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getTagStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): GridColumnDef<IamTag>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'name',
      id: 'name',
      label: translator?.translate('Name') ?? 'Name',
      searchable: true,
      filterable: true,
      exportable: true,
      header: () =>
        flexRenderComponent(SortButtonComponent, {
          inputs: { label: translator?.translate('Name') ?? 'Name' },
        }),
      cell: (info) =>
        `<span class="font-medium">${info.getValue<string>()}</span>`,
    },
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      label: translator?.translate('Created.F') ?? 'Created',
      filterable: true,
      exportable: true,
      size: 160,
      header: () =>
        flexRenderComponent(SortButtonComponent, {
          inputs: { label: translator?.translate('Created.F') ?? 'Created' },
        }),
      cell: (info) => {
        const value = info.getValue<string>();
        if (!value) return '—';
        return new Date(value).toLocaleDateString('es-ES', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      },
    },
  ];
};
