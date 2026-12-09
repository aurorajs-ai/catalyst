import { IAM_CLIENT_READER } from '@bridges/iam/client/index.js';
import { OAuthClientReaderAdapter } from '@bridges/o-auth/client/adapters/index.js';
import { Provider } from '@nestjs/common';

export const iamClientReaderBridge: Provider = {
  provide: IAM_CLIENT_READER,
  useExisting: OAuthClientReaderAdapter,
};
