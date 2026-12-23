/**
 * Value of the cookie `name` in a `Cookie` header, or null. No cookie-parser middleware required.
 * The value is not decoded: the session identifier is base64url. Only the space and the tab separate
 * cookies: `trim()` also removes U+00A0, and a name with that byte in front escapes the browser rules
 * of the `__Host-` prefix, so a sibling subdomain could plant a session.
 */
export const oAuthParseCookie = (header: string | undefined, name: string): string | null => {
  const prefix = `${name}=`;
  const pair = header
    ?.split(';')
    .map((candidate) => candidate.replace(/^[ \t]+|[ \t]+$/g, ''))
    .find((candidate) => candidate.startsWith(prefix));

  return pair?.slice(prefix.length) || null;
};
