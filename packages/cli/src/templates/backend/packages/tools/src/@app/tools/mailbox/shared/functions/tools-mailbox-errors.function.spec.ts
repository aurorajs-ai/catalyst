import { ConflictException } from '@nestjs/common';
import { toolsMailboxTranslateDeleteError } from './tools-mailbox-errors.function.js';

// Drizzle surfaces the driver error as `DrizzleQueryError.cause`.
const queryError = (code: string) => new Error('Failed query', { cause: { code } });

describe('toolsMailboxTranslateDeleteError', () => {
  it.each([
    ['23503', 'foreign_key_violation'],
    ['23001', 'restrict_violation'],
  ])('translates SQLSTATE %s (%s) into the 409 mailboxInUse', (code) => {
    const translated = toolsMailboxTranslateDeleteError(queryError(code));

    expect(translated).toBeInstanceOf(ConflictException);
    expect((translated as ConflictException).getResponse()).toEqual({
      statusCode: 409,
      message: 'The mailbox is in use and cannot be deleted',
      translation: 'tools.error.mailboxInUse',
    });
  });

  it('returns any other error unchanged', () => {
    const error = queryError('23505');

    expect(toolsMailboxTranslateDeleteError(error)).toBe(error);
  });
});
