import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/index.js';
import { IamPermissionWriterAdapter } from '@bridges/iam/permission/adapters/index.js';
import { Provider } from '@nestjs/common';

export const iamPermissionWriterBridge: Provider = {
  provide: IAM_PERMISSION_WRITER,
  useExisting: IamPermissionWriterAdapter,
};
