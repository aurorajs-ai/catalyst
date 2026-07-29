import { BadRequestException } from '@nestjs/common';

/**
 * Validates that `redirectUri` is an absolute http(s) URL with no fragment.
 *
 * This is the backend gate (defense in depth) matching the frontend validator.
 * The persisted value is what BR-OAUTH-AUTHCODE-005 (exact-match anti-open-redirect
 * at /authorize) and BR-OAUTH-HUBSESSION-002 (same-origin baseline for
 * post_logout_redirect_uri) read at runtime — so only clean absolute URIs may enter.
 *
 * Rules:
 * - Must start with http:// or https://
 * - Must be parseable as a URL
 * - Must NOT contain a fragment (#)
 *
 * @throws BadRequestException when the URI is invalid
 */
export function hubValidateRedirectUri(uri: string): void {
  if (!uri) {
    throw new BadRequestException({
      message: 'redirectUri is required',
      translation: 'hub.error.redirectUriRequired',
    });
  }

  let parsed: URL;
  try {
    parsed = new URL(uri);
  } catch {
    throw new BadRequestException({
      message: `redirectUri is not a valid URL: ${uri}`,
      translation: 'hub.error.redirectUriInvalid',
    });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new BadRequestException({
      message: `redirectUri must use http or https scheme, got: ${parsed.protocol}`,
      translation: 'hub.error.redirectUriInvalidScheme',
    });
  }

  if (parsed.hash) {
    throw new BadRequestException({
      message: `redirectUri must not contain a fragment (#), got: ${uri}`,
      translation: 'hub.error.redirectUriHasFragment',
    });
  }
}
