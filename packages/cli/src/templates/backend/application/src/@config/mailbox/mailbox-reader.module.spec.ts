import { AUDITING_HTTP_MONITOR } from '@aurora/modules/index.js';
import { ClassProvider, FactoryProvider, Provider } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { GoogleMailboxReaderService } from '@aurora/modules/mailbox/google/index.js';
import { ImapMailboxReaderService } from '@aurora/modules/mailbox/imap/index.js';
import {
  MAILBOX_PROVIDER,
  MailboxConnection,
  MailboxReaderService,
} from '@aurora/modules/mailbox/index.js';
import { Microsoft365MailboxReaderService } from '@aurora/modules/mailbox/microsoft-365/index.js';

import { MailboxReaderDispatcherService } from './mailbox-reader-dispatcher.service.js';
import { mailboxReaderProviderBindings } from './mailbox-reader.module.js';

function findClassBinding(bindings: Provider[], token: unknown): ClassProvider {
  const binding = bindings.find(
    (candidate): candidate is ClassProvider =>
      typeof candidate === 'object' &&
      candidate !== null &&
      (candidate as ClassProvider).provide === token,
  );
  if (!binding) {
    throw new Error('No binding found for the requested token');
  }
  return binding;
}

const monitoredFetch = vi.fn();
const httpMonitor = { createFetch: vi.fn(() => monitoredFetch) };
const monitorProvider = { provide: AUDITING_HTTP_MONITOR, useValue: httpMonitor };

function findFactoryBinding(bindings: Provider[], token: unknown): FactoryProvider {
  const binding = bindings.find(
    (candidate): candidate is FactoryProvider =>
      typeof candidate === 'object' &&
      candidate !== null &&
      (candidate as FactoryProvider).provide === token &&
      'useFactory' in candidate,
  );
  if (!binding) {
    throw new Error('No factory binding found for the requested token');
  }
  return binding;
}

describe('mailboxReaderProviderBindings', () => {
  beforeEach(() => {
    httpMonitor.createFetch.mockClear();
  });

  it('binds MailboxReaderService to MailboxReaderDispatcherService by useClass', () => {
    expect(findClassBinding(mailboxReaderProviderBindings, MailboxReaderService).useClass).toBe(
      MailboxReaderDispatcherService,
    );
  });

  it('registers every adapter class for the dispatcher to receive', () => {
    expect(mailboxReaderProviderBindings).toContain(ImapMailboxReaderService);
    for (const adapter of [Microsoft365MailboxReaderService, GoogleMailboxReaderService]) {
      expect(findFactoryBinding(mailboxReaderProviderBindings, adapter).inject).toEqual([
        AUDITING_HTTP_MONITOR,
      ]);
    }
  });

  it('builds the Google adapter with a fetch monitored as system google at METADATA level', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [monitorProvider, ...mailboxReaderProviderBindings],
    }).compile();

    expect(moduleRef.get(GoogleMailboxReaderService)).toBeInstanceOf(GoogleMailboxReaderService);
    expect(httpMonitor.createFetch).toHaveBeenCalledWith({ system: 'google', level: 'METADATA' });
  });

  it('builds the Microsoft adapter with a fetch monitored as microsoft-graph, masking the OAuth secrets', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [monitorProvider, ...mailboxReaderProviderBindings],
    }).compile();

    expect(moduleRef.get(Microsoft365MailboxReaderService)).toBeInstanceOf(
      Microsoft365MailboxReaderService,
    );
    expect(httpMonitor.createFetch).toHaveBeenCalledWith({
      system: 'microsoft-graph',
      level: 'PAYLOAD',
      maskedBodyFields: ['client_secret', 'access_token', 'refresh_token'],
    });
  });

  it('resolves the port to a dispatcher built from the real adapters', async () => {
    // Instantiating proves nothing on its own: what matters is that the container can build the
    // bound class from the registered adapters, and that it satisfies the abstract port.
    const moduleRef = await Test.createTestingModule({
      providers: [monitorProvider, ...mailboxReaderProviderBindings],
    }).compile();
    const port = moduleRef.get(MailboxReaderService);

    expect(port).toBeInstanceOf(MailboxReaderDispatcherService);
    expect(port).toBeInstanceOf(MailboxReaderService);
    expect(typeof port.listMessages).toBe('function');
    expect(typeof port.getAttachmentContent).toBe('function');
    expect(typeof port.moveMessage).toBe('function');
    expect(typeof port.testConnection).toBe('function');
  });

  // The dispatcher spec passes fakes by position, so only the container proves which real adapter
  // each `@Inject` receives.
  it.each([
    [MAILBOX_PROVIDER.MICROSOFT_365, Microsoft365MailboxReaderService, ImapMailboxReaderService],
    [MAILBOX_PROVIDER.IMAP, ImapMailboxReaderService, Microsoft365MailboxReaderService],
    [MAILBOX_PROVIDER.GOOGLE, GoogleMailboxReaderService, ImapMailboxReaderService],
  ] as const)(
    'routes %s connections to their real adapter',
    async (provider, expectedAdapter, otherAdapter) => {
      const moduleRef = await Test.createTestingModule({
        providers: [monitorProvider, ...mailboxReaderProviderBindings],
      }).compile();
      const expected = vi
        .spyOn(moduleRef.get(expectedAdapter), 'testConnection')
        .mockResolvedValue(undefined);
      const other = vi.spyOn(moduleRef.get(otherAdapter), 'testConnection');
      const connection: MailboxConnection = { address: 'box@example.com', provider, secret: '{}' };

      await moduleRef.get(MailboxReaderService).testConnection(connection, ['Inbox']);

      expect(expected).toHaveBeenCalledWith(connection, ['Inbox']);
      expect(other).not.toHaveBeenCalled();
    },
  );

  // Requirement "The port is bound to a per-mailbox dispatcher, and binding it is a code decision"
  // (backend-mailbox-reading spec): the binding is a fixed useClass a reviewer reads in a diff,
  // never a runtime switch. Source-scanned because "no environment read, no ternary" is a property
  // of the FILE TEXT, not of any runtime value it could produce.
  it.each(['mailbox-reader.module.ts', 'mailbox-reader-dispatcher.service.ts'])(
    'reads no environment variable and branches on nothing to pick the implementation in %s',
    (fileName) => {
      const source = readFileSync(join(import.meta.dirname, fileName), 'utf8');

      expect(source).not.toMatch(/process\.env/);
      expect(source).not.toMatch(/\?\s*[A-Za-z]/); // no ternary selecting a class
    },
  );
});
