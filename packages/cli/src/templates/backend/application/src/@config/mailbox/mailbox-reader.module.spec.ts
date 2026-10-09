import { ClassProvider, Provider } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { MailboxReaderService } from '@aurora/modules/mailbox/index.js';
import { Microsoft365MailboxReaderService } from '@aurora/modules/mailbox/microsoft-365/index.js';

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

describe('mailboxReaderProviderBindings', () => {
  it('binds MailboxReaderService to Microsoft365MailboxReaderService by useClass', () => {
    expect(findClassBinding(mailboxReaderProviderBindings, MailboxReaderService).useClass).toBe(
      Microsoft365MailboxReaderService,
    );
  });

  it('the bound class actually satisfies the MailboxReaderService port', () => {
    // Instantiating proves nothing on its own: what matters is that the bound class extends the
    // abstract port, so callers typed against `MailboxReaderService` get working methods.
    const binding = findClassBinding(mailboxReaderProviderBindings, MailboxReaderService);
    const instance = new binding.useClass();

    expect(instance).toBeInstanceOf(MailboxReaderService);
    expect(typeof instance.listMessages).toBe('function');
    expect(typeof instance.getAttachmentContent).toBe('function');
    expect(typeof instance.moveMessage).toBe('function');
    expect(typeof instance.testConnection).toBe('function');
  });

  // Requirement "Exactly one adapter is bound per project, and binding it is a code decision"
  // (backend-mailbox-reading spec): the choice is a fixed useClass a reviewer reads in a diff,
  // never a runtime switch. Source-scanned because "no environment read, no ternary" is a property
  // of the FILE TEXT, not of any runtime value it could produce.
  it('reads no environment variable and branches on nothing to pick the implementation', () => {
    const source = readFileSync(join(import.meta.dirname, 'mailbox-reader.module.ts'), 'utf8');

    expect(source).not.toMatch(/process\.env/);
    expect(source).not.toMatch(/\?\s*[A-Za-z]/); // no ternary selecting a class
  });
});
