import { IAM_CLIENT_READER } from '@bridges/iam/client/ports/iam-client-reader.token';
import { OAuthClientReaderAdapter } from '@bridges/o-auth/client/adapters/o-auth-client-reader.adapter';
import { Provider } from '@nestjs/common';

export const iamClientReaderBridge: Provider = {
  provide: IAM_CLIENT_READER,
  useExisting: OAuthClientReaderAdapter,
};
