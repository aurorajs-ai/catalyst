import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

// `statusCode` in each body is what lets @nestjs/apollo surface the error as its GraphQL status
// instead of masking it as a 500. Messages never carry a secret.

export function toolsMailboxBadRequest(
  translation: string,
  message: string,
  placeholders: Record<string, string>,
): BadRequestException {
  return new BadRequestException({ statusCode: 400, message, translation, placeholders });
}

export function toolsMailboxNotFound(id: string): NotFoundException {
  return new NotFoundException({
    statusCode: 404,
    message: `ToolsMailbox with id: ${id}, not found`,
    translation: 'tools.error.mailboxNotFound',
    placeholders: { id },
  });
}

export function toolsMailboxDirectionNotConfigured(direction: string): BadRequestException {
  return toolsMailboxBadRequest(
    'tools.error.mailboxDirectionNotConfigured',
    `The mailbox has no ${direction} direction configured`,
    { direction },
  );
}

// Postgres foreign_key_violation. Drizzle surfaces the driver error as `DrizzleQueryError.cause`.
const FOREIGN_KEY_VIOLATION = '23503';

/**
 * A mailbox another bounded context still references cannot be deleted. `tools` does not know its
 * consumers, so the error says the mailbox is in use and never names who uses it; any other
 * failure is returned unchanged.
 */
export function toolsMailboxTranslateDeleteError(error: unknown): unknown {
  const cause =
    error instanceof Error ? (error.cause as { code?: unknown } | undefined) : undefined;

  if (cause?.code !== FOREIGN_KEY_VIOLATION) return error;

  return new ConflictException({
    statusCode: 409,
    message: 'The mailbox is in use and cannot be deleted',
    translation: 'tools.error.mailboxInUse',
  });
}

/**
 * The platform mailer is off: a send through a mailbox cannot happen and must say so.
 *
 * @rule BR-TOOLS-MAILBOX-004
 */
export class ToolsMailboxMailerDisabledException extends ServiceUnavailableException {
  constructor() {
    super({
      statusCode: 503,
      message: 'The platform mailer is disabled (MAILER_ENABLED is not true)',
      translation: 'tools.error.mailboxMailerDisabled',
    });
  }
}
