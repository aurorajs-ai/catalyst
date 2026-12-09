import { CREDENTIAL_VERIFIER } from '@aurora/modules/index.js';
import { IamCredentialVerifierAdapter } from '@bridges/iam/user/adapters/index.js';
import { Provider } from '@nestjs/common';

export const credentialVerifierBridge: Provider = {
  provide: CREDENTIAL_VERIFIER,
  useExisting: IamCredentialVerifierAdapter,
};
