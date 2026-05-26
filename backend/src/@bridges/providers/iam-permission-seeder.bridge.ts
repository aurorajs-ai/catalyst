import { IamPermissionSeederAdapter } from '@bridges/iam/permission/adapters/iam-permission-seeder.adapter';
import { IAM_PERMISSION_SEEDER } from '@bridges/iam/permission/ports/iam-permission-seeder.token';
import { Provider } from '@nestjs/common';

export const iamPermissionSeederBridge: Provider = {
  provide: IAM_PERMISSION_SEEDER,
  useExisting: IamPermissionSeederAdapter,
};
