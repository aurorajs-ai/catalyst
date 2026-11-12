import { businessPartnerPortalAnthropicBuildDocumentBlock } from './business-partner-portal-anthropic-build-document-block.function.js';

class FakeError extends Error {}

const CONTENT = Buffer.from('%PDF-1.7 fictitious bytes');
const create = (message: string) => new FakeError(message);

describe('businessPartnerPortalAnthropicBuildDocumentBlock', () => {
  it('sends a PDF as a base64 document block', () => {
    expect(
      businessPartnerPortalAnthropicBuildDocumentBlock(CONTENT, 'application/pdf', create),
    ).toEqual({
      type: 'document',
      source: { type: 'base64', media_type: 'application/pdf', data: CONTENT.toString('base64') },
    });
  });

  it.each(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])(
    'sends %s as a base64 image block with the declared media type',
    (mediaType) => {
      expect(businessPartnerPortalAnthropicBuildDocumentBlock(CONTENT, mediaType, create)).toEqual({
        type: 'image',
        source: { type: 'base64', media_type: mediaType, data: CONTENT.toString('base64') },
      });
    },
  );

  it.each(['image/tiff', 'text/plain', ''])(
    'throws the error the caller gave, naming the media type %j',
    (mediaType) => {
      const act = () =>
        businessPartnerPortalAnthropicBuildDocumentBlock(CONTENT, mediaType, create);

      expect(act).toThrow(FakeError);
      expect(act).toThrow(`"${mediaType}"`);
      expect(act).toThrow('GIF');
    },
  );
});
