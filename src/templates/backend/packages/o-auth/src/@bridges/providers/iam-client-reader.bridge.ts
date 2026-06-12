import { IAM_CLIENT_READER } from '@bridges/iam/client';
import { OAuthClientReaderAdapter } from '@bridges/o-auth/client/adapters';
import { Provider } from '@nestjs/common';

export const iamClientReaderBridge: Provider = {
  provide: IAM_CLIENT_READER,
  useExisting: OAuthClientReaderAdapter,
};
