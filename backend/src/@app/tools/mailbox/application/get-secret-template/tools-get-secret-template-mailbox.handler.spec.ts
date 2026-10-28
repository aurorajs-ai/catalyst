import { ToolsMailboxDirectionEnum } from '@api/graphql.js';
import { MailboxCatalogProviders } from '@aurora/modules/mailbox/index.js';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsGetSecretTemplateMailboxHandler } from './tools-get-secret-template-mailbox.handler.js';

describe('ToolsGetSecretTemplateMailboxHandler', () => {
  let handler: ToolsGetSecretTemplateMailboxHandler;
  const providers = { inboundDescriptor: vi.fn(), outboundDescriptor: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    providers.inboundDescriptor.mockReturnValue({ parse: vi.fn(), template: 'INBOUND-TEMPLATE' });
    providers.outboundDescriptor.mockReturnValue({
      parse: vi.fn(),
      template: 'OUTBOUND-TEMPLATE',
      createTransport: vi.fn(),
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsGetSecretTemplateMailboxHandler,
        { provide: MailboxCatalogProviders, useValue: providers },
      ],
    }).compile();

    handler = moduleRef.get(ToolsGetSecretTemplateMailboxHandler);
  });

  it('returns the inbound descriptor template for an inbound provider', async () => {
    const result = await handler.main(ToolsMailboxDirectionEnum.INBOUND, 'IMAP');

    expect(result).toEqual({ template: 'INBOUND-TEMPLATE' });
    expect(providers.inboundDescriptor).toHaveBeenCalledWith('IMAP');
    expect(providers.outboundDescriptor).not.toHaveBeenCalled();
  });

  it('returns the outbound descriptor template for an outbound provider, even when the name is also an inbound one', async () => {
    const result = await handler.main(ToolsMailboxDirectionEnum.OUTBOUND, 'MICROSOFT_365');

    expect(result).toEqual({ template: 'OUTBOUND-TEMPLATE' });
    expect(providers.outboundDescriptor).toHaveBeenCalledWith('MICROSOFT_365');
    expect(providers.inboundDescriptor).not.toHaveBeenCalled();
  });

  it.each([
    [ToolsMailboxDirectionEnum.INBOUND, 'SMTP'],
    [ToolsMailboxDirectionEnum.OUTBOUND, 'IMAP'],
    [ToolsMailboxDirectionEnum.INBOUND, 'NOT_A_PROVIDER'],
  ])(
    'rejects %s provider %s, which is outside the direction set, without a lookup',
    async (direction, provider) => {
      await expect(handler.main(direction, provider)).rejects.toBeInstanceOf(BadRequestException);

      expect(providers.inboundDescriptor).not.toHaveBeenCalled();
      expect(providers.outboundDescriptor).not.toHaveBeenCalled();
    },
  );
});
