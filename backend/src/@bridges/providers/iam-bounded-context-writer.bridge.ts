import { IamBoundedContextWriterAdapter } from '@bridges/iam/bounded-context/adapters/iam-bounded-context-writer.adapter';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/ports/iam-bounded-context-writer.token';
import { Provider } from '@nestjs/common';

export const iamBoundedContextWriterBridge: Provider = {
  provide: IAM_BOUNDED_CONTEXT_WRITER,
  useExisting: IamBoundedContextWriterAdapter,
};
