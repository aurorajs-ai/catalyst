import { OAuthApplicationProvisionerAdapter } from '@bridges/o-auth/application/adapters/index.js';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/index.js';
import { Provider } from '@nestjs/common';

export const oAuthApplicationProvisionerBridge: Provider = {
  provide: OAUTH_APPLICATION_PROVISIONER,
  useExisting: OAuthApplicationProvisionerAdapter,
};
