import { IAM_PERMISSION_SEEDER } from '@bridges/iam/permission/index.js';
import { IamPermissionSeederAdapter } from '@bridges/iam/permission/adapters/index.js';
import { Provider } from '@nestjs/common';

export const iamPermissionSeederBridge: Provider = {
  provide: IAM_PERMISSION_SEEDER,
  useExisting: IamPermissionSeederAdapter,
};
