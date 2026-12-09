import {
  ACCOUNT_CACHE_INVALIDATOR,
  AuthenticationCacheInvalidatorAdapter,
} from '@aurora/modules/index.js';
import { Provider } from '@nestjs/common';

export const accountCacheInvalidatorBridge: Provider = {
  provide: ACCOUNT_CACHE_INVALIDATOR,
  useExisting: AuthenticationCacheInvalidatorAdapter,
};
