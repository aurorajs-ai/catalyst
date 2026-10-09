import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from './mailbox-reader.error.js';

describe('MailboxReaderError', () => {
  it('is an Error carrying the given code and message', () => {
    const error = new MailboxReaderError(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND, 'No folder');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(MailboxReaderError);
    expect(error.code).toBe('FOLDER_NOT_FOUND');
    expect(error.message).toBe('No folder');
    expect(error.name).toBe('MailboxReaderError');
  });

  it('exposes the six neutral categories', () => {
    expect(Object.values(MAILBOX_READER_ERROR_CODE).sort()).toEqual([
      'FOLDER_NOT_FOUND',
      'INVALID_CREDENTIALS',
      'MAILBOX_UNREACHABLE',
      'MESSAGE_NOT_FOUND',
      'PROVIDER_UNAVAILABLE',
      'UNEXPECTED_RESPONSE',
    ]);
  });
});
