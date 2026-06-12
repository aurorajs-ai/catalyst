import { IamBoundedContextSeederAdapter } from '@bridges/iam/bounded-context/adapters';
import { IAM_BOUNDED_CONTEXT_SEEDER } from '@bridges/iam/bounded-context';
import { Provider } from '@nestjs/common';

export const iamBoundedContextSeederBridge: Provider = {
  provide: IAM_BOUNDED_CONTEXT_SEEDER,
  useExisting: IamBoundedContextSeederAdapter,
};
