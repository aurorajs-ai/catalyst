import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/index.js';
import { IamBoundedContextWriterAdapter } from '@bridges/iam/bounded-context/adapters/index.js';
import { Provider } from '@nestjs/common';

export const iamBoundedContextWriterBridge: Provider = {
  provide: IAM_BOUNDED_CONTEXT_WRITER,
  useExisting: IamBoundedContextWriterAdapter,
};
