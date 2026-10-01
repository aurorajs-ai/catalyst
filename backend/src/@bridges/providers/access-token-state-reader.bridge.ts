import { ACCESS_TOKEN_STATE_READER } from '@aurora/modules/index.js';
import { OAuthAccessTokenStateReaderAdapter } from '@bridges/o-auth/access-token/adapters/index.js';
import { Provider } from '@nestjs/common';

export const accessTokenStateReaderBridge: Provider = {
  provide: ACCESS_TOKEN_STATE_READER,
  useExisting: OAuthAccessTokenStateReaderAdapter,
};
