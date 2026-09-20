import { IamTenantWriterAdapter } from '@bridges/iam/tenant/adapters/index.js';
import { IAM_TENANT_WRITER } from '@bridges/iam/tenant/index.js';
import { Provider } from '@nestjs/common';

export const iamTenantWriterBridge: Provider = {
  provide: IAM_TENANT_WRITER,
  useExisting: IamTenantWriterAdapter,
};
