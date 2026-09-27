/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamCountAccountService } from '@app/iam/account/application/count/iam-count-account.service.js';
import { IamDeleteAccountsService } from '@app/iam/account/application/delete/iam-delete-accounts.service.js';
import { IamGetAccountsService } from '@app/iam/account/application/get/iam-get-accounts.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { iamForeignManagedWhere, iamStripWindowingKeys } from '@app/iam/shared/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteAccountsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: IamDeleteAccountsService,
    private readonly getService: IamGetAccountsService,
    private readonly countService: IamCountAccountService,
  ) {}

  /**
   * @rule BR-IAM-ACCOUNT-005 — a bulk delete whose filter matches a foreign-managed record refuses as a whole.
   */
  @EmitEvent('iam.account.deleted')
  @Format(IamAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount[]> {
    // #region managed record guard (T-201 design D4) — runs BEFORE any other read or write
    // Same decide/describe split as the bulk-update guard (iam-update-accounts.handler.ts): the
    // verdict comes from IamCountAccountService (WHERE-only, immune to either pagination
    // channel), and only once it proves an offender exists does a SEPARATELY bounded (limit: 1)
    // read describe it, with the caller's constraint windowing keys stripped.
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

    const accounts = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return accounts;
  }
}
