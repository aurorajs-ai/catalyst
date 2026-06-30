import { ACCOUNT_CACHE_INVALIDATOR, AuthenticationCacheInvalidatorAdapter } from '@aurora/modules';
import { Provider } from '@nestjs/common';

export const accountCacheInvalidatorBridge: Provider = {
  provide: ACCOUNT_CACHE_INVALIDATOR,
  useExisting: AuthenticationCacheInvalidatorAdapter,
};
