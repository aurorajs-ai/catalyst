import { BadRequestException } from '@nestjs/common';

import { toolsMailboxAssertSingleAddress } from './tools-mailbox-single-address.function.js';

const failureOf = (value: string, field: 'address' | 'recipient') => {
  try {
    toolsMailboxAssertSingleAddress(value, field);
  } catch (error) {
    return error as BadRequestException;
  }
};

describe('toolsMailboxAssertSingleAddress', () => {
  it.each(['invoices@acme.example', 'a.b+tag@sub.example.com'])(
    'accepts the address %j',
    (value) => {
      expect(() => toolsMailboxAssertSingleAddress(value, 'address')).not.toThrow();
    },
  );

  it.each([
    'not-an-address',
    'a@b.c, d@e.f',
    'a@b.c; d@e.f',
    'Name <a@b.c>',
    '"Name"@b.c',
    'a b@c.d',
    '',
  ])('refuses %j with a 400', (value) => {
    expect(failureOf(value, 'address')).toBeInstanceOf(BadRequestException);
  });

  it('names the field in the translation key', () => {
    const address = JSON.stringify(failureOf('x', 'address')?.getResponse());
    const recipient = JSON.stringify(failureOf('x', 'recipient')?.getResponse());

    expect(address).toContain('tools.error.mailboxInvalidAddress');
    expect(recipient).toContain('tools.error.mailboxInvalidRecipient');
  });
});
