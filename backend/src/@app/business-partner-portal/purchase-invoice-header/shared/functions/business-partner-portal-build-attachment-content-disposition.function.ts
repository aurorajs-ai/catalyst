const FALLBACK_FILENAME = 'document';

/**
 * Builds a `Content-Disposition: attachment` value from a filename that came from a user upload.
 * The quoted `filename` is ASCII-only with no quote, backslash or control character, so the value
 * cannot break out of the header; the RFC 5987 `filename*` keeps the real name for clients that
 * understand it.
 */
export const businessPartnerPortalBuildAttachmentContentDisposition = (
  originFilename: string,
): string => {
  const asciiName =
    originFilename
      // oxlint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/["\\]/g, '_')
      .replace(/[^\x20-\x7e]/g, '_')
      .trim() || FALLBACK_FILENAME;
  const encodedName = encodeURIComponent(
    originFilename.replace(/[\u0000-\u001f\u007f]/g, ''),
  ).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

  return `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`;
};
