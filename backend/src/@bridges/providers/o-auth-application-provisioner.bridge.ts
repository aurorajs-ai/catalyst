import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application';
import { OAuthApplicationProvisionerAdapter } from '@bridges/o-auth/application/adapters';
import { Provider } from '@nestjs/common';

export const oAuthApplicationProvisionerBridge: Provider = {
  provide: OAUTH_APPLICATION_PROVISIONER,
  useExisting: OAuthApplicationProvisionerAdapter,
};
