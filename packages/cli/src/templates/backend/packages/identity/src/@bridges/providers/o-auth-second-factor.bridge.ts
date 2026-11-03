import { IamSecondFactorAdapter } from '@bridges/iam/user/adapters/index.js';
import { OAUTH_SECOND_FACTOR } from '@bridges/o-auth/second-factor/index.js';
import { Provider } from '@nestjs/common';

export const oAuthSecondFactorBridge: Provider = {
  provide: OAUTH_SECOND_FACTOR,
  useExisting: IamSecondFactorAdapter,
};
