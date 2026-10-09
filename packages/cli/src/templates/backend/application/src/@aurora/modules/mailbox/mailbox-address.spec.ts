import { isMailboxAddress } from './mailbox-address.js';

describe('isMailboxAddress', () => {
  it.each(['invoices@acme.example', "o'neill@contoso.com", 'a&b=c@contoso.com'])(
    'accepts the single address %j',
    (address) => {
      expect(isMailboxAddress(address)).toBe(true);
    },
  );

  it.each([
    'a/b@acme.example',
    'a?x=1@acme.example',
    'a#b@acme.example',
    'a%2Fb@acme.example',
    'a\\b@acme.example',
    'a b@acme.example',
    'a@acme.example b',
    'a@acme.example\nb@acme.example',
    'a@acme.example\r',
    'a@b@acme.example',
    'no-at-sign',
    '@acme.example',
    'a@',
    '',
  ])('rejects the address %j', (address) => {
    expect(isMailboxAddress(address)).toBe(false);
  });
});
