/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D5/D6/D7 — atomic account sync + isUser
 * diff + isPrincipal uniqueness on update; add-bpp-iam-provisioning, task
 * 3.3). Mirrors HubCreateAppHandler's transaction pattern.
 *
 * Order inside the transaction matters:
 *  1. D7 guard (assertPrincipalUniqueness) runs FIRST — rejects before any write.
 *  2. D6 account sync (syncAccountForPartnerContactUpdate) runs SECOND — it
 *     MUTATES `payload.accountId` in place, so...
 *  3. Obj.diff runs AFTER the sync, so a changed accountId is captured in the
 *     update. `payload.password` is transient (task 3.1's `extend input`) and
 *     never persisted as a partner-contact column.
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactByIdInput,
  IamAccount,
} from '@api/graphql';
import {
  BusinessPartnerPortalFindPartnerContactByIdService,
  BusinessPartnerPortalUpdatePartnerContactByIdService,
} from '@app/business-partner-portal/partner-contact';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface BppTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

@Injectable()
export class BusinessPartnerPortalUpdatePartnerContactByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePartnerContactByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerContactByIdService,
    /* #region customizations */
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BppTransactionalConnection,
    private readonly provisioning: BusinessPartnerPortalIamProvisioningService,
    /* #endregion customizations */
  ) {}

  @EmitEvent('businessPartnerPortal.partnerContact.updated')
  @ApplySchema(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: IamAccount },
  ): Promise<BusinessPartnerPortalPartnerContact> {
    const partnerContact = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!partnerContact) {
      throw new NotFoundException(
        `BusinessPartnerPortalPartnerContact with id: ${payload.id}, not found`,
      );
    }

    /* #region customizations */
    const currentAccount = handlerMeta?.currentAccount;
    const password = payload.password;

    const wasUser = Boolean(partnerContact.isUser);
    const willBeUser = payload.isUser ?? wasUser;
    if (!wasUser && willBeUser && !currentAccount) {
      throw new UnauthorizedException(
        '[BusinessPartnerPortalUpdatePartnerContact] Authenticated account is required to provision portal access. Ensure the endpoint carries @CurrentAccount().',
      );
    }

    await this.db.transaction(async (t) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          transaction: t,
        },
      };
      const txOptions = txMeta.repositoryOptions ?? {};

      // 1. D7 — reject a conflicting principal BEFORE any write.
      await this.provisioning.assertPrincipalUniqueness(
        partnerContact.businessPartnerId,
        payload.isPrincipal,
        payload.id,
        txOptions,
      );

      // 2. D5/D6 — provision/sync/deprovision by isUser diff. Mutates
      //    payload.accountId in place.
      await this.provisioning.syncAccountForPartnerContactUpdate(
        payload,
        partnerContact,
        partnerContact.tenantId,
        password,
        currentAccount as IamAccount,
        txOptions,
      );

      // 3. Diff AFTER the account sync so a changed accountId is captured.
      const dataToUpdate = Obj.diff(payload, partnerContact);

      await this.updateByIdService.main(
        {
          ...dataToUpdate,
          id: payload.id,
        },
        constraint,
        txMeta,
      );
    });
    /* #endregion customizations */

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
