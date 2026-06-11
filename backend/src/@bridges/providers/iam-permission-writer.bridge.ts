import { IamPermissionWriterAdapter } from '@bridges/iam/permission';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/ports/iam-permission-writer.token';
import { Provider } from '@nestjs/common';

export const iamPermissionWriterBridge: Provider = {
  provide: IAM_PERMISSION_WRITER,
  useExisting: IamPermissionWriterAdapter,
};
