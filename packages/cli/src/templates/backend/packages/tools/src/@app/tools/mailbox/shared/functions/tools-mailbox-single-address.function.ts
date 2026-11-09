import { toolsMailboxBadRequest } from './tools-mailbox-errors.function.js';

// One address and nothing else: no list separator, angle bracket, quote or whitespace.
const SINGLE_ADDRESS_PATTERN = /^[^\s@,;<>"]+@[^\s@,;<>"]+$/;

const INVALID: Record<'address' | 'recipient', [string, string]> = {
  address: ['tools.error.mailboxInvalidAddress', 'The address must be one valid e-mail address'],
  recipient: [
    'tools.error.mailboxInvalidRecipient',
    'The recipient must be one valid e-mail address',
  ],
};

/** Throws a 400 unless `value` is exactly one e-mail address; the message never echoes it. */
export function toolsMailboxAssertSingleAddress(
  value: string,
  field: 'address' | 'recipient',
): void {
  if (SINGLE_ADDRESS_PATTERN.test(value)) return;

  const [translation, message] = INVALID[field];
  throw toolsMailboxBadRequest(translation, message, {});
}
