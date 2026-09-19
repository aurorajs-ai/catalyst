import { StorageAccountSharedAccessSignatureService } from '../domain/index.js';

export interface StorageAccountApplySharedAccessSignatureOptions {
  // Expiration duration in MILLISECONDS (see `SharedAccessSignatureExpiration`).
  expiration: number;
  wrapperObject?: Record<string, unknown>;
}

// Applies a READ shared-access signature to a URL, optionally wrapping the
// signed URL into a `wrapperObject` under its `url` key.
//
// FAIL-CLOSED: unlike the legacy helper (which caught signing errors and
// returned the raw, unsigned URL), any signing error PROPAGATES. This function
// never returns an unsigned URL.
export function storageAccountApplySharedAccessSignatureFunction(
  url: string,
  sharedAccessSignatureService: StorageAccountSharedAccessSignatureService,
  options: { expiration: number },
): string;
export function storageAccountApplySharedAccessSignatureFunction<
  TWrapper extends Record<string, unknown>,
>(
  url: string,
  sharedAccessSignatureService: StorageAccountSharedAccessSignatureService,
  options: { expiration: number; wrapperObject: TWrapper },
): TWrapper & { url: string };
export function storageAccountApplySharedAccessSignatureFunction(
  url: string,
  sharedAccessSignatureService: StorageAccountSharedAccessSignatureService,
  options: StorageAccountApplySharedAccessSignatureOptions,
): string | (Record<string, unknown> & { url: string }) {
  if (!sharedAccessSignatureService) {
    throw new Error(
      'storageAccountApplySharedAccessSignatureFunction requires a shared-access-signature service (fail-closed).',
    );
  }

  // Signing errors propagate; the raw URL is never returned.
  const signedUrl = sharedAccessSignatureService.generateReadSharedAccessSignature(
    url,
    options.expiration,
  );

  if (options.wrapperObject !== undefined) {
    return { ...options.wrapperObject, url: signedUrl };
  }

  return signedUrl;
}
