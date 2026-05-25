import { IamBoundedContextSeederAdapter } from '@bridges/iam/bounded-context/adapters/iam-bounded-context-seeder.adapter';
import { IAM_BOUNDED_CONTEXT_SEEDER } from '@bridges/o-auth/seeding/ports/iam-bounded-context-seeder.token';
import { Provider } from '@nestjs/common';

export const iamBoundedContextSeederBridge: Provider = {
  provide: IAM_BOUNDED_CONTEXT_SEEDER,
  useExisting: IamBoundedContextSeederAdapter,
};
