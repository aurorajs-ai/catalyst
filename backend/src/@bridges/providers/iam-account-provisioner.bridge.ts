import { IAM_ACCOUNT_PROVISIONER } from '@bridges/iam/account/index.js';
import { IamAccountProvisionerAdapter } from '@bridges/iam/account/adapters/index.js';
import { Provider } from '@nestjs/common';

export const iamAccountProvisionerBridge: Provider = {
  provide: IAM_ACCOUNT_PROVISIONER,
  useExisting: IamAccountProvisionerAdapter,
};
