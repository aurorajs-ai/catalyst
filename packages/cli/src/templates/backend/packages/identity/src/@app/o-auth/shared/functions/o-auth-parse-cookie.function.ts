/**
 * Value of the cookie `name` in a `Cookie` header, or null. No cookie-parser middleware required.
 * The value is not decoded: the session identifier is base64url.
 */
export const oAuthParseCookie = (header: string | undefined, name: string): string | null => {
  const prefix = `${name}=`;
  const pair = header?.split(';').find((candidate) => candidate.trim().startsWith(prefix));

  return pair?.trim().slice(prefix.length) || null;
};
