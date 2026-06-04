import { CREDENTIAL_VERIFIER } from '@aurora/modules/authentication/domain/ports';
import { IamCredentialVerifierAdapter } from '@bridges/iam/user/adapters/iam-credential-verifier.adapter';
import { Provider } from '@nestjs/common';

export const credentialVerifierBridge: Provider = {
  provide: CREDENTIAL_VERIFIER,
  useExisting: IamCredentialVerifierAdapter,
};
