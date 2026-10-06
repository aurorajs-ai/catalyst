import { IAM_ACCOUNT_SESSION_REVOKER } from '@bridges/iam/account-session/index.js';
import { OAuthAccountSessionRevokerAdapter } from '@bridges/o-auth/session/adapters/index.js';
import { Provider } from '@nestjs/common';

export const iamAccountSessionRevokerBridge: Provider = {
  provide: IAM_ACCOUNT_SESSION_REVOKER,
  useExisting: OAuthAccountSessionRevokerAdapter,
};
