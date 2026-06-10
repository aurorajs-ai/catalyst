import { OAuthApplicationProvisionerAdapter } from '@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/ports/o-auth-application-provisioner.token';
import { Provider } from '@nestjs/common';

export const oAuthApplicationProvisionerBridge: Provider = {
  provide: OAUTH_APPLICATION_PROVISIONER,
  useExisting: OAuthApplicationProvisionerAdapter,
};
