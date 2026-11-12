import type Anthropic from '@anthropic-ai/sdk';

type ImageMediaType = 'image/png' | 'image/jpeg' | 'image/webp';

/**
 * The block that hands a stored document to the model: a PDF as a document, a PNG, JPEG or WebP as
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
  return mediaType === 'image/png' || mediaType === 'image/jpeg' || mediaType === 'image/webp';
}
