import type Anthropic from '@anthropic-ai/sdk';

type ImageMediaType = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

/**
 * The content block that carries the original document to the model: a PDF as a document, an image
 * as an image. Both steps send the same media types. Each step names its own error for a type the
 * provider cannot read, so a caller keeps the failure semantics it has (the job translates it).
 */
export function businessPartnerPortalAnthropicBuildDocumentBlock(
  content: Buffer,
  mediaType: string,
  createError: (message: string) => Error,
): Anthropic.DocumentBlockParam | Anthropic.ImageBlockParam {
  const data = content.toString('base64');

  if (mediaType === 'application/pdf') {
    return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } };
  }

  if (isImageMediaType(mediaType)) {
    return { type: 'image', source: { type: 'base64', media_type: mediaType, data } };
  }

  throw createError(
    `The Anthropic provider reads PDF, PNG, JPEG, WebP and GIF documents; received "${mediaType}".`,
  );
}

function isImageMediaType(mediaType: string): mediaType is ImageMediaType {
  return (
    mediaType === 'image/png' ||
    mediaType === 'image/jpeg' ||
    mediaType === 'image/webp' ||
    mediaType === 'image/gif'
  );
}
