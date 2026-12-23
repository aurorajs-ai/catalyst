import { BROWSER_SESSION_RESOLVER } from '@aurora/modules/index.js';
import { OAuthBrowserSessionResolverAdapter } from '@bridges/o-auth/browser-session/adapters/index.js';
import { Provider } from '@nestjs/common';

export const browserSessionResolverBridge: Provider = {
  provide: BROWSER_SESSION_RESOLVER,
  useExisting: OAuthBrowserSessionResolverAdapter,
};
