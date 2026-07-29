import { IAM_PERMISSION_SEEDER } from '@bridges/iam/permission';
import { IamPermissionSeederAdapter } from '@bridges/iam/permission/adapters';
import { Provider } from '@nestjs/common';

export const iamPermissionSeederBridge: Provider = {
  provide: IAM_PERMISSION_SEEDER,
  useExisting: IamPermissionSeederAdapter,
};
