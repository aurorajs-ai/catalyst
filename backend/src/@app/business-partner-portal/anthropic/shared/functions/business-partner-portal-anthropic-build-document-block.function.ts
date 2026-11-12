import type Anthropic from '@anthropic-ai/sdk';

const IMAGE_MEDIA_TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
type ImageMediaType = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

/**
 * The block that hands a stored document to the model: a PDF as a document, a PNG, JPEG, WebP or GIF as
 * an image. Null for any other media type, so each step reports it with its own unrecoverable error.
 */
export function businessPartnerPortalAnthropicBuildDocumentBlock(
  content: Buffer,
  mediaType: string,
): Anthropic.DocumentBlockParam | Anthropic.ImageBlockParam | null {
  const data = content.toString('base64');

  if (mediaType === 'application/pdf') {
    return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } };
  }

  if (isImageMediaType(mediaType)) {
    return { type: 'image', source: { type: 'base64', media_type: mediaType, data } };
  }

  return null;
}

function isImageMediaType(mediaType: string): mediaType is ImageMediaType {
  return IMAGE_MEDIA_TYPES.includes(mediaType);
}
