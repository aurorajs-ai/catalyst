import type { HandlerMeta, QueryStatement, WhereClause } from '@aurorajs.dev/core-back';
import { ConflictException, HttpStatus } from '@nestjs/common';

/**
 * `HandlerMeta.meta.managedBy` convention (design D2 of add-iam-managed-by):
 *
 * - **What belongs in it**: a stable string naming the module that owns the rows being written —
 *   in practice the owning bounded-context name (e.g. `business-partner-portal`). It is set ONLY
 *   by server-side code that writes on behalf of that module: a
 *   `@bridges/<supplier-bc>/…/adapters/*.adapter.ts` that receives it explicitly from its
 *   consumer.
 * - **What does NOT belong in it**: anything derived from the request (headers, body, arguments,
 *   JWT claims); user or permission identity (that is `@Auth`/`dPermissions`/`currentAccount`);
 *   tenant scope (`dTenants`); any value a REST controller or GraphQL resolver computes. A
 *   transport NEVER sets `meta.managedBy`.
 * - **How it is read**: only through this file's functions, which narrow `unknown` to
 *   `string | undefined` with a type check, never a cast (HR-ACL-001). Handlers never read
 *   `handlerMeta.meta.managedBy` inline.
 */

/** Narrows `handlerMeta.meta.managedBy` to `string | undefined` — never trusts a non-string value. */
export function iamCallerManagedBy(handlerMeta?: HandlerMeta): string | undefined {
  const value = handlerMeta?.meta?.managedBy;
  return typeof value === 'string' ? value : undefined;
}

/**
 * Rejects a write to a record managed by a DIFFERENT module than the caller declares — including
 * when the caller declares none. A record with `managedBy = null` (IAM-managed) is always
 * writable. Call this right after the handler's own find/`NotFoundException`, before every other
 * guard.
 */
export function iamAssertManagedRecordWritable(
  record: { managedBy?: string | null } | null | undefined,
  handlerMeta?: HandlerMeta,
): void {
  const recordManagedBy = record?.managedBy;
  if (recordManagedBy == null) return;

  const callerManagedBy = iamCallerManagedBy(handlerMeta);
  if (recordManagedBy === callerManagedBy) return;

  throw new ConflictException({
    statusCode: HttpStatus.CONFLICT,
    message: `This record is managed by "${recordManagedBy}" and cannot be written by another caller`,
    translation: 'iam.error.managedRecordLocked',
    placeholders: { managedBy: recordManagedBy },
  });
}

/**
 * The WHERE clause matching bulk-update/delete "offenders" — rows a caller's filter would touch
 * but does not have standing to write, per `iamAssertManagedRecordWritable`'s same rule.
 */
export function iamForeignManagedWhere(handlerMeta?: HandlerMeta): WhereClause {
  const callerManagedBy = iamCallerManagedBy(handlerMeta);

  if (callerManagedBy === undefined) {
    return { managedBy: { isNull: false } };
  }

  return { and: [{ managedBy: { isNull: false } }, { managedBy: { ne: callerManagedBy } }] };
}

// A read used to DESCRIBE an offender must not carry the caller's own
// `limit`/`offset`/`order`/`aggregation` into its own bounded window — see
// iam-update-accounts.handler.ts (original home of this function, before the tenant bulk guards
// needed it too). `@aurorajs.dev/core-back` only uses lodash's `omit` for this internally
// (`drizzle-base.repository.ts`) and does not re-export it, and lodash is not a direct dependency
// of this app — plain destructuring avoids adding one. `where` is deliberately NOT stripped: it is
// the caller's legitimate scope and the write honours it, so the description read must too.
export function iamStripWindowingKeys(statement?: QueryStatement): QueryStatement | undefined {
  if (!statement) return statement;
  const { limit, offset, order, aggregation, ...rest } = statement;
  return rest;
}
