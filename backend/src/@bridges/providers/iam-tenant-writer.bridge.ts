import { IAM_TENANT_WRITER } from '@bridges/iam/tenant';
import { IamTenantWriterAdapter } from '@bridges/iam/tenant/adapters';
import { Provider } from '@nestjs/common';

export const iamTenantWriterBridge: Provider = {
  provide: IAM_TENANT_WRITER,
  useExisting: IamTenantWriterAdapter,
};
