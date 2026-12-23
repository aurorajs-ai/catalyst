import type { OAuthBrowserSessionState } from '../../domain/flows.types.js';
import type { OAuthBrowserSessionIdentity } from './o-auth-browser-session.service.js';

/** What the browser may know about a live session. */
export const oAuthBrowserSessionState = ({
  accountId,
  actorAccountId,
  identityKey,
  expiresAt,
}: OAuthBrowserSessionIdentity): OAuthBrowserSessionState => ({
  isAuthenticated: true,
  accountId,
  actorAccountId,
  identityKey,
  expiresAt: expiresAt.toISOString(),
});
