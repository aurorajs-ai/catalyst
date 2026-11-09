import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';

// `statusCode` in each body is what lets @nestjs/apollo surface the error as its GraphQL status
// instead of masking it as a 500. Messages never carry a secret.

export function toolsFileStorageBadRequest(
  translation: string,
  message: string,
  placeholders: Record<string, string>,
): BadRequestException {
  return new BadRequestException({ statusCode: 400, message, translation, placeholders });
}

export function toolsFileStorageNotFound(id: string): NotFoundException {
  return new NotFoundException({
    statusCode: 404,
    message: `ToolsFileStorage with id: ${id}, not found`,
    translation: 'tools.error.fileStorageNotFound',
    placeholders: { id },
  });
}

// Postgres foreign_key_violation (ON DELETE NO ACTION) and restrict_violation (ON DELETE RESTRICT):
// which one a delete raises depends on how the referencing BC declared its FK. Drizzle surfaces the
// driver error as `DrizzleQueryError.cause`.
const FILE_STORAGE_IN_USE_CODES: readonly unknown[] = ['23503', '23001'];

/**
 * A file storage another bounded context still references cannot be deleted. `tools` does not know
 * its consumers, so the error says the file storage is in use and never names who uses it; any
 * other failure is returned unchanged.
 *
 * @rule BR-TOOLS-FILE-STORAGE-003
 */
export function toolsFileStorageTranslateDeleteError(error: unknown): unknown {
  const cause =
    error instanceof Error ? (error.cause as { code?: unknown } | undefined) : undefined;

  if (!FILE_STORAGE_IN_USE_CODES.includes(cause?.code)) return error;

  return new ConflictException({
    statusCode: 409,
    message: 'The file storage is in use and cannot be deleted',
    translation: 'tools.error.fileStorageInUse',
  });
}
