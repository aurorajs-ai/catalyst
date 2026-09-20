import { IAM_BOUNDED_CONTEXT_SEEDER } from '@bridges/iam/bounded-context/index.js';
import { IamBoundedContextSeederAdapter } from '@bridges/iam/bounded-context/adapters/index.js';
import { Provider } from '@nestjs/common';

export const iamBoundedContextSeederBridge: Provider = {
  provide: IAM_BOUNDED_CONTEXT_SEEDER,
  useExisting: IamBoundedContextSeederAdapter,
};
