import { ClassProvider } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { googleInboundDescriptor } from '@aurora/modules/mailbox/google/index.js';
import { imapInboundDescriptor } from '@aurora/modules/mailbox/imap/index.js';
import {
  MAILBOX_OUTBOUND_PROVIDER,
  MAILBOX_PROVIDER,
  MailboxCatalogProviders,
} from '@aurora/modules/mailbox/index.js';
import { microsoft365InboundDescriptor } from '@aurora/modules/mailbox/microsoft-365/index.js';
import { googleOutboundDescriptor } from '@aurora/modules/mailbox/outbound/google/index.js';
import { microsoft365OutboundDescriptor } from '@aurora/modules/mailbox/outbound/microsoft-365/index.js';
import { smtpOutboundDescriptor } from '@aurora/modules/mailbox/outbound/smtp/index.js';

import { mailboxCatalogProviderBindings } from './mailbox-catalog-providers.module.js';
import { MailboxCatalogProvidersService } from './mailbox-catalog-providers.service.js';

describe('mailboxCatalogProviderBindings', () => {
  it('binds MailboxCatalogProviders to MailboxCatalogProvidersService by a fixed useClass', () => {
    const binding = mailboxCatalogProviderBindings.find(
      (candidate): candidate is ClassProvider =>
        typeof candidate === 'object' &&
        (candidate as ClassProvider).provide === MailboxCatalogProviders,
    );

    expect(binding?.useClass).toBe(MailboxCatalogProvidersService);
  });

  it('resolves the abstract class to the service through the container', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [...mailboxCatalogProviderBindings],
    }).compile();

    const catalog = moduleRef.get(MailboxCatalogProviders);

    expect(catalog).toBeInstanceOf(MailboxCatalogProvidersService);
    expect(catalog).toBeInstanceOf(MailboxCatalogProviders);
  });

  // The binding is a code decision a reviewer reads in a diff, never a runtime switch. Source-scanned
  // because "no environment read" is a property of the FILE TEXT.
  it.each(['mailbox-catalog-providers.module.ts', 'mailbox-catalog-providers.service.ts'])(
    'reads no environment variable in %s',
    (fileName) => {
      const source = readFileSync(join(import.meta.dirname, fileName), 'utf8');

      expect(source).not.toMatch(/process\.env/);
    },
  );
});

describe('MailboxCatalogProvidersService', () => {
  const catalog = new MailboxCatalogProvidersService();

  it.each([
    [MAILBOX_PROVIDER.MICROSOFT_365, microsoft365InboundDescriptor],
    [MAILBOX_PROVIDER.IMAP, imapInboundDescriptor],
    [MAILBOX_PROVIDER.GOOGLE, googleInboundDescriptor],
  ] as const)('returns the %s inbound descriptor by provider only', (provider, descriptor) => {
    expect(catalog.inboundDescriptor(provider)).toBe(descriptor);
  });

  it.each([
    [MAILBOX_OUTBOUND_PROVIDER.SMTP, smtpOutboundDescriptor],
    [MAILBOX_OUTBOUND_PROVIDER.MICROSOFT_365, microsoft365OutboundDescriptor],
    [MAILBOX_OUTBOUND_PROVIDER.GOOGLE, googleOutboundDescriptor],
  ] as const)('returns the %s outbound descriptor by provider only', (provider, descriptor) => {
    expect(catalog.outboundDescriptor(provider)).toBe(descriptor);
  });

  it('covers every declared inbound and outbound provider', () => {
    for (const provider of Object.values(MAILBOX_PROVIDER)) {
      expect(typeof catalog.inboundDescriptor(provider).parse).toBe('function');
    }
    for (const provider of Object.values(MAILBOX_OUTBOUND_PROVIDER)) {
      expect(typeof catalog.outboundDescriptor(provider).createTransport).toBe('function');
    }
  });
});
