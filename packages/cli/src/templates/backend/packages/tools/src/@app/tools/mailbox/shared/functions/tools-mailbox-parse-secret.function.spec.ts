// The parse-to-400 mapping shared by the save path and the stateless unsaved tests. The descriptors
// are fakes whose parsers reject a secret containing "MALFORMED".
import {
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  type MailboxCatalogProviders,
} from '@aurora/modules/mailbox/index.js';
import { BadRequestException } from '@nestjs/common';

import { toolsMailboxParseSecret } from './tools-mailbox-parse-secret.function.js';
import { TOOLS_MAILBOX_DIRECTION } from './tools-mailbox-resolve-directions.function.js';

describe('toolsMailboxParseSecret', () => {
  const inboundParse = vi.fn();
  const outboundParse = vi.fn();
  const inboundDescriptor = vi.fn();
  const outboundDescriptor = vi.fn();
  const providers = {
    inboundDescriptor,
    outboundDescriptor,
  } as unknown as MailboxCatalogProviders;

  const rejectMalformed = (secret: string) => {
    if (secret.includes('MALFORMED')) {
      throw new MailboxReaderError(
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
        '"host" is required',
      );
    }
  };

  beforeEach(() => {
    vi.clearAllMocks();
    inboundParse.mockImplementation(rejectMalformed);
    outboundParse.mockImplementation(rejectMalformed);
    inboundDescriptor.mockReturnValue({ parse: inboundParse });
    outboundDescriptor.mockReturnValue({ parse: outboundParse });
  });

  it('uses the inbound descriptor for the inbound direction only', () => {
    toolsMailboxParseSecret(providers, TOOLS_MAILBOX_DIRECTION.INBOUND, 'IMAP', '{"host":"h"}');

    expect(inboundDescriptor).toHaveBeenCalledWith('IMAP');
    expect(inboundParse).toHaveBeenCalledWith('{"host":"h"}');
    expect(outboundDescriptor).not.toHaveBeenCalled();
  });

  it('uses the outbound descriptor for the outbound direction only', () => {
    toolsMailboxParseSecret(providers, TOOLS_MAILBOX_DIRECTION.OUTBOUND, 'SMTP', '{"host":"h"}');

    expect(outboundDescriptor).toHaveBeenCalledWith('SMTP');
    expect(outboundParse).toHaveBeenCalledWith('{"host":"h"}');
    expect(inboundDescriptor).not.toHaveBeenCalled();
  });

  it.each([TOOLS_MAILBOX_DIRECTION.INBOUND, TOOLS_MAILBOX_DIRECTION.OUTBOUND])(
    'maps a %s parser failure to a 400 that names the field and never carries a value',
    (direction) => {
      const failure = (() => {
        try {
          toolsMailboxParseSecret(providers, direction, 'GOOGLE', '{"MALFORMED":"SUPER-SECRET"}');
        } catch (error) {
          return error;
        }
      })();

      expect(failure).toBeInstanceOf(BadRequestException);
      const body = JSON.stringify((failure as BadRequestException).getResponse());
      expect(body).toContain('tools.error.mailboxSecretInvalid');
      expect(body).toContain(direction);
      expect(body).toContain('\\"host\\" is required');
      expect(body).not.toContain('SUPER-SECRET');
    },
  );

  it.each([
    [TOOLS_MAILBOX_DIRECTION.OUTBOUND, 'IMAP'],
    [TOOLS_MAILBOX_DIRECTION.INBOUND, 'SMTP'],
    [TOOLS_MAILBOX_DIRECTION.INBOUND, 'NOPE'],
    [TOOLS_MAILBOX_DIRECTION.OUTBOUND, 'toString'],
  ])(
    'rejects a %s provider outside its catalog (%s) with a 400 before any lookup',
    (direction, provider) => {
      const failure = (() => {
        try {
          toolsMailboxParseSecret(providers, direction, provider, '{"MALFORMED":"SUPER-SECRET"}');
        } catch (error) {
          return error;
        }
      })();

      expect(failure).toBeInstanceOf(BadRequestException);
      const response = (failure as BadRequestException).getResponse();
      expect(response).toEqual({
        statusCode: 400,
        message: `Provider ${provider} is not a ${direction} provider`,
        translation: 'tools.error.mailboxProviderNotInDirection',
        placeholders: { direction, provider },
      });
      expect(JSON.stringify(response)).not.toContain('SUPER-SECRET');
      expect(inboundDescriptor).not.toHaveBeenCalled();
      expect(outboundDescriptor).not.toHaveBeenCalled();
      expect(inboundParse).not.toHaveBeenCalled();
      expect(outboundParse).not.toHaveBeenCalled();
    },
  );

  it('rethrows any other error instead of reporting it as a bad secret', () => {
    inboundParse.mockImplementation(() => {
      throw new TypeError('bug');
    });

    expect(() =>
      toolsMailboxParseSecret(providers, TOOLS_MAILBOX_DIRECTION.INBOUND, 'IMAP', '{}'),
    ).toThrow(TypeError);
  });
});
