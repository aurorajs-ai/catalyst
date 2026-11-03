/**
 * Extracts the `hub_session` value from the Cookie request header string. Returns null when
 * absent. No cookie-parser middleware required.
 */
export const oAuthParseHubSessionCookie = (cookieHeader: string | undefined): string | null => {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)hub_session=([^;]+)/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    // A malformed percent-encoded value (e.g. 'abc%') makes decodeURIComponent throw URIError.
    // Treat an unparseable cookie as absent — fail-closed: redirect to sign-in rather than
    // surfacing a 500.
    return null;
  }
};
