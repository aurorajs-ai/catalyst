import { IAM_ACCOUNT_PROVISIONER } from '@bridges/iam/account';
import { IamAccountProvisionerAdapter } from '@bridges/iam/account/adapters';
import { Provider } from '@nestjs/common';

export const iamAccountProvisionerBridge: Provider = {
  provide: IAM_ACCOUNT_PROVISIONER,
  useExisting: IamAccountProvisionerAdapter,
};
