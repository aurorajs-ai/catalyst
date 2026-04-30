/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type IamPermissionRole } from '@src/src/app/aurora.types';

export const getPermissionRoleStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<IamPermissionRole>[] => {
  const { translator = null } = properties ?? {};

  return [];
};
