const PRIVATE_ROUTE_MARKER = '/private/';

// Best-effort percent-decode: returns the decoded form when the input is valid
// percent-encoding, otherwise the input untouched. Never throws — a filename
// with a literal `%` that is NOT a valid `%HH` sequence (e.g. `50% off.pdf`) is
// common and legitimate, and must not abort signing.
function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// Extracts the private-file relative path from a URL (or bare path). It strips
// scheme/host, query and hash, and the private-route prefix if present, leaving
// the raw relative path (still un-canonicalized — the caller canonicalizes).
//
// Percent-decoding is applied ONLY to the full-URL branch: `new URL(url).pathname`
// returns a PERCENT-ENCODED path, whereas Express `@Param` (the serving side, see
// StorageAccountGetPrivateFileController) hands back an already-DECODED path, so
// decoding here makes both sides canonicalize the same string (a space or
// non-ASCII char would otherwise sign fine but 403 forever on serve). A bare path
// is already raw and is NOT decoded — doing so would double-decode a filename that
// literally contains a `%HH`-looking substring (e.g. `report%41.pdf` → `reportA.pdf`).
export function storageAccountExtractPrivateRelativePathFromUrl(url: string): string {
  let pathname: string;

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) {
    const rawPathname = new URL(url).pathname.split('?')[0].split('#')[0];
    pathname = safeDecodeURIComponent(rawPathname);
  } else {
    pathname = url.split('?')[0].split('#')[0];
  }

  const markerIndex = pathname.indexOf(PRIVATE_ROUTE_MARKER);
  if (markerIndex !== -1) {
    return pathname.slice(markerIndex + PRIVATE_ROUTE_MARKER.length);
  }

  return pathname.replace(/^\/+/, '');
}
