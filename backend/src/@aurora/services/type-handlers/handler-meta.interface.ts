import { AuditingMeta } from '@aurorajs.dev/core-back';

/**
 * Metadata passed to handler methods.
 * Replaces scattered timezone/auditing args with a single object.
 * Always the LAST argument in handler signatures.
 */
export interface RepositoryOptions {
  auditing?: AuditingMeta;
  [key: string]: unknown;
}

export interface HandlerMeta {
  timezone?: string;
  repositoryOptions?: RepositoryOptions;
  meta?: Record<string, unknown>;
}
