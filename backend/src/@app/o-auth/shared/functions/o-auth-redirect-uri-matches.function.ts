const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const parseUrl = (value: string): URL | null => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

/**
 * RFC 8252 §7.3: an `http` redirect on a loopback host is registered once and the port is chosen
 * at run time, so only the port may differ. Returns both parsed URLs when the registration is an
 * `http` loopback URL and the presented one has the same scheme, the same host and no userinfo.
 */
const sameLoopbackHost = (registered: string, presented: string): [URL, URL] | null => {
  const registeredUrl = parseUrl(registered);
  const presentedUrl = parseUrl(presented);
  if (!registeredUrl || !presentedUrl) return null;

  const isLoopbackRegistration =
    registeredUrl.protocol === 'http:' && LOOPBACK_HOSTS.has(registeredUrl.hostname);
  if (!isLoopbackRegistration) return null;

  const sameSchemeAndHost =
    presentedUrl.protocol === registeredUrl.protocol &&
    presentedUrl.hostname === registeredUrl.hostname &&
    presentedUrl.username === '' &&
    presentedUrl.password === '';

  return sameSchemeAndHost ? [registeredUrl, presentedUrl] : null;
};

/**
 * Does the `redirect_uri` presented to `/authorize` match the one registered on the client?
 * Exact string match, except that an `http` loopback registration (`localhost`, `127.0.0.1`,
 * `[::1]`) ignores ONLY the port: scheme, host, path and query must still be equal. Reason: the
 * SPA of each worktree runs on its own port against one shared registration.
 *
 * The authorization code keeps the PRESENTED value, so the exact binding checked at the code
 * exchange (BR-OAUTH-AUTHCODE-003) is unaffected.
 *
 * @rule BR-OAUTH-AUTHCODE-008
 */
export const oAuthRedirectUriMatches = (registered: string, presented: string): boolean => {
  if (registered === presented) return true;

  const urls = sameLoopbackHost(registered, presented);
  if (!urls) return false;

  const [registeredUrl, presentedUrl] = urls;
  return (
    registeredUrl.pathname === presentedUrl.pathname &&
    registeredUrl.search === presentedUrl.search &&
    registeredUrl.hash === presentedUrl.hash
  );
};

/**
 * Twin of `oAuthRedirectUriMatches` for the post-logout same-origin check: same origin, except
 * that an `http` loopback registration ignores only the port.
 *
 * @rule BR-OAUTH-HUBSESSION-006
 */
export const oAuthRedirectOriginMatches = (registered: string, presented: string): boolean => {
  const registeredUrl = parseUrl(registered);
  const presentedUrl = parseUrl(presented);
  if (!registeredUrl || !presentedUrl) return false;

  return registeredUrl.origin === presentedUrl.origin || !!sameLoopbackHost(registered, presented);
};
