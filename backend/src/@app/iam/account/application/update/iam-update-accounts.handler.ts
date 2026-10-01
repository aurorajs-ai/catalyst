/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount, IamUpdateAccountsInput } from '@api/graphql.js';
import { IamCountAccountService } from '@app/iam/account/application/count/iam-count-account.service.js';
import { IamGetAccountsService } from '@app/iam/account/application/get/iam-get-accounts.service.js';
import { IamUpdateAccountsService } from '@app/iam/account/application/update/iam-update-accounts.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { iamForeignManagedWhere, iamStripWindowingKeys } from '@app/iam/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IAM_ACCOUNT_SESSION_REVOKER,
  IIamAccountSessionRevoker,
} from '@bridges/iam/account-session/index.js';
import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateAccountsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: IamUpdateAccountsService,
    private readonly getService: IamGetAccountsService,
    private readonly countService: IamCountAccountService,
    @Inject(IAM_ACCOUNT_SESSION_REVOKER)
    private readonly sessionRevoker: IIamAccountSessionRevoker,
  ) {}

  /**
   * @rule BR-IAM-ACCOUNT-003 — dApplicationCodes/dPermissions/dTenants are readonly for clients.
   * @rule BR-IAM-ACCOUNT-005 — a bulk update whose filter matches a foreign-managed record refuses as a whole.
   */
  @EmitEvent('iam.account.updated')
  @ApplySchema({ schema: IamAccountFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateAccountsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount[]> {
    // #region managed record guard (T-201 design D4) — runs BEFORE any other read or write
    // Same decide/describe split as the type-immutability guard below: the verdict comes from
    // IamCountAccountService (WHERE-only, immune to either pagination channel), and only once it
    // proves an offender exists does a SEPARATELY bounded (limit: 1) read describe it, with the
    // caller's constraint windowing keys stripped.
    const managedOffenderWhere = queryStatement?.where
      ? { and: [queryStatement.where, iamForeignManagedWhere(handlerMeta)] }
      : iamForeignManagedWhere(handlerMeta);

    const managedOffenderCount = await this.countService.main(
      { where: managedOffenderWhere },
      constraint,
      handlerMeta,
    );

    if (managedOffenderCount > 0) {
      const [managedOffender] = await this.getService.main(
        { where: managedOffenderWhere, limit: 1 },
        iamStripWindowingKeys(constraint),
        handlerMeta,
      );

      throw new ConflictException({
        message: managedOffender
          ? `Record ${managedOffender.id} is managed by "${managedOffender.managedBy}" and can only be updated or deleted by that module`
          : 'At least one matched account is managed by another module and can only be updated or deleted by it',
        translation: 'iam.error.managedRecordLockedBulk',
        placeholders: {
          id: managedOffender?.id ?? '',
          managedBy: managedOffender?.managedBy ?? '',
        },
      });
    }
    // #endregion

    // #region reject hasAddChildTenants on bulk updates
    // Unlike create/update-by-id, a bulk update has no single "existing" account to recompute
    // dTenants against — one payload is applied to every matched row. Letting this flag through
    // would flip it on every matched account with no per-account recompute at all. The GraphQL
    // IamUpdateAccountsInput does not declare the field (the REST IamUpdateAccountsDto does), but
    // it is a real, non-readOnly FieldSchema entry (`hasAddChildTenants`), so a client can still
    // send it — `@ApplySchema` accepts it before main() runs, and only this check refuses it.
    if ('hasAddChildTenants' in payload) {
      throw new ConflictException({
        message:
          'hasAddChildTenants cannot be changed through a bulk update — update the account individually',
        translation: 'iam.error.hasAddChildTenantsBulkNotAllowed',
      });
    }
    // #endregion

    // #region type immutability (product decision: no conversion path — delete + recreate instead)
    // A bulk update has no single "existing" record to diff against: one SQL statement
    // is applied to every account the filter matches, so a mismatch on ANY matched row
    // must abort the whole batch — there is no way to persist "everyone except that row".
    //
    // TWO CHANNELS CAN CARRY PAGINATION INTO A GUARD READ, NOT ONE. `get` forwards
    // `limit`/`offset` to the SQL (`toRqbFindConfig`), but `update` compiles ONLY `where`
    // (`compileWhereSql`) — an `UPDATE ... WHERE` has no window to forward. So (1) `queryStatement`
    // — this handler's own statement — must never be forwarded unmodified into a guard read, and
    // (2) `constraint`, even though the two-parameter convention treats it as "server-side scope,
    // forwarded unchanged", is CLIENT-SUPPLIED on this endpoint's resolver/controller and gets
    // merged OVER `queryStatement` by `mergeQueryConstraintStatement` (`merge({}, query,
    // constraint)` — the last source wins on scalar keys). A caller who cannot smuggle pagination
    // through `query` can still send `constraint: { offset: 999999 }`, or the more direct
    // `constraint: { limit: 0 }`, which overrides ANY literal bound this handler sets. Neither
    // channel can be neutralised by picking a cleverer literal or a bigger `limit` — a bound is
    // still a bound the caller's own input can override.
    //
    // THE FIX SEPARATES THE VERDICT FROM THE MESSAGE. DECIDE with an operation pagination cannot
    // attach to at all: `IamCountAccountService` → `executeCount` → `connection.$count(this.table,
    // this.compileWhereSql(translation))` compiles WHERE ONLY — there is no `limit`/`offset`
    // parameter for either channel to poison, by construction, not by remembering to strip one.
    // Only once the count proves an offender exists do we run a SECOND, separately bounded read
    // (`limit: 1`) purely to DESCRIBE it for the error message — that read strips the caller's
    // `constraint.limit`/`offset`/`order`/`aggregation` (never its `where`, which is legitimate
    // scope the write honours and the description must too). If a poisoned `constraint` still
    // blinds this second read, the message loses the offending id — the gate has already fired.
    if (payload.type !== undefined) {
      const mismatchWhere = queryStatement?.where
        ? { and: [queryStatement.where, { type: { ne: payload.type } }] }
        : { type: { ne: payload.type } };

      const offenderCount = await this.countService.main(
        { where: mismatchWhere },
        constraint,
        handlerMeta,
      );

      if (offenderCount > 0) {
        const [mismatched] = await this.getService.main(
          { where: mismatchWhere, limit: 1 },
          iamStripWindowingKeys(constraint),
          handlerMeta,
        );

        if (mismatched) {
          throw new ConflictException({
            message: `The account type cannot be changed once created (affected account: ${mismatched.id}, current: ${mismatched.type})`,
            translation: 'iam.error.typeImmutableBulk',
            placeholders: { id: mismatched.id, type: mismatched.type },
          });
        }

        // The count already proved an offender exists — this is NOT "no offender", it is "the
        // describe read could not name one" (e.g. a poisoned `constraint` blinded it too). Do
        // not interpolate an unknown id; use the placeholder-less key instead.
        throw new ConflictException({
          message:
            'The account type cannot be changed once created for at least one of the matched accounts',
          translation: 'iam.error.typeImmutableBulkUnidentified',
        });
      }
    }
    // #endregion

    // #region matched ids to revoke (deactivation only)
    // Resolved BEFORE the write, with the same `where` the UPDATE compiles: the write may stop
    // the rows matching a filter that depends on `isActive`. Windowing keys are stripped on both
    // channels because an `UPDATE ... WHERE` has no window, so the revoked set must not have one.
    const deactivatedIds =
      payload.isActive === false
        ? (
            await this.getService.main(
              { where: queryStatement?.where },
              iamStripWindowingKeys(constraint),
              handlerMeta,
            )
          ).map((account) => account.id)
        : [];
    // #endregion

    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    // Synchronous after the write, not via `iam.account.updated` (fire-and-forget): a failed
    // revocation fails the request instead of leaving tokens alive silently.
    if (deactivatedIds.length > 0) {
      await this.sessionRevoker.revokeAllForAccounts(deactivatedIds);
    }

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
