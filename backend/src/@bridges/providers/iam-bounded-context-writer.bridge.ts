import { IamBoundedContextWriterAdapter } from '@bridges/iam/bounded-context/adapters';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context';
import { Provider } from '@nestjs/common';

export const iamBoundedContextWriterBridge: Provider = {
  provide: IAM_BOUNDED_CONTEXT_WRITER,
  useExisting: IamBoundedContextWriterAdapter,
};
