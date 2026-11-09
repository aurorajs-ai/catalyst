import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  toolsFileStorageNotFound,
  toolsFileStorageTranslateDeleteError,
} from './tools-file-storage-errors.function.js';

// Drizzle surfaces the driver error as `DrizzleQueryError.cause`.
const queryError = (code: string) => new Error('Failed query', { cause: { code } });

describe('toolsFileStorageTranslateDeleteError', () => {
  it.each([
    ['23503', 'foreign_key_violation'],
    ['23001', 'restrict_violation'],
  ])('translates SQLSTATE %s (%s) into the 409 fileStorageInUse', (code) => {
    const translated = toolsFileStorageTranslateDeleteError(queryError(code));

    expect(translated).toBeInstanceOf(ConflictException);
    expect((translated as ConflictException).getResponse()).toEqual({
      statusCode: 409,
      message: 'The file storage is in use and cannot be deleted',
      translation: 'tools.error.fileStorageInUse',
    });
  });

  it('never names the referencing table that the driver detail carries', () => {
    const error = new Error('Failed query', {
      cause: {
        code: '23503',
        detail: 'Key (id) is still referenced from table "business_partner_portal_legal_entity".',
      },
    });

    const translated = toolsFileStorageTranslateDeleteError(error) as ConflictException;

    expect(JSON.stringify(translated.getResponse())).not.toContain('business_partner_portal');
  });

  it('returns any other error unchanged', () => {
    const error = queryError('23505');

    expect(toolsFileStorageTranslateDeleteError(error)).toBe(error);
  });

  it('returns a value that is not an Error unchanged', () => {
    expect(toolsFileStorageTranslateDeleteError('boom')).toBe('boom');
  });
});

describe('toolsFileStorageNotFound', () => {
  it('is a translated 404 that carries only the id', () => {
    const error = toolsFileStorageNotFound('fs-1');

    expect(error).toBeInstanceOf(NotFoundException);
    expect(error.getResponse()).toEqual({
      statusCode: 404,
      message: 'ToolsFileStorage with id: fs-1, not found',
      translation: 'tools.error.fileStorageNotFound',
      placeholders: { id: 'fs-1' },
    });
  });
});
