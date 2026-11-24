/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D5/D6/D7 — atomic account sync + isUser
 * diff + isPrincipal uniqueness on update; add-bpp-iam-provisioning, task
 * 3.3). Mirrors HubCreateAppHandler's transaction pattern.
 *
 * Order inside the transaction matters:
 *  1. D7 guard (assertPrincipalUniqueness) runs FIRST — rejects before any write.
 *  2. D6 account sync (syncAccountForPartnerContactUpdate) runs SECOND — it
 *     MUTATES `payload.accountId` AND `payload.tenantId` in place (F1/F2), so...
 *  3. F3 strips the transient `password`, THEN Obj.diff runs — capturing the
 *     mutated accountId/tenantId in the update while never diffing password.
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactByIdInput,
  IamAccount,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/find/business-partner-portal-find-partner-contact-by-id.service.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contact-by-id.service.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.js';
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
  @ApplySchema({ schema: BusinessPartnerPortalPartnerContactFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
    account: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    const partnerContact = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!partnerContact) {
      throw new NotFoundException(
        `BusinessPartnerPortalPartnerContact with id: ${payload.id}, not found`,
      );
    }

    /* #region customizations */
    const password = payload.password;

    const wasUser = Boolean(partnerContact.isUser);
    const willBeUser = payload.isUser ?? wasUser;
    if (!wasUser && willBeUser && !account) {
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

      // 1. D7 — reject a conflicting principal BEFORE any write. Resolve the
      //    EFFECTIVE target partner (the payload's businessPartnerId when the
      //    contact is being moved, otherwise the stored one) and the EFFECTIVE
      //    isPrincipal (the payload's value when present, otherwise the stored
      //    one) — checking against the partner being LEFT, or skipping the
      //    check because the payload omitted isPrincipal on an
      //    already-principal contact, both let BR-BPP-004 break on a move.
      const effectiveBusinessPartnerId =
        payload.businessPartnerId ?? partnerContact.businessPartnerId;
      const effectiveIsPrincipal = payload.isPrincipal ?? partnerContact.isPrincipal;
      await this.provisioning.assertPrincipalUniqueness(
        effectiveBusinessPartnerId,
        effectiveIsPrincipal,
        payload.id,
        txOptions,
      );

      // 2. F1/F2/D5/D6 — provision/sync/deprovision by isUser diff; forces
      //    payload.tenantId from the parent business partner (F2) and owns
      //    payload.accountId in every branch (F1). Mutates payload in place.
      await this.provisioning.syncAccountForPartnerContactUpdate(
        payload,
        partnerContact,
        password,
        account,
        txOptions,
      );

      // 3. F3 — strip the transient password, THEN diff AFTER the account
      //    sync so the mutated accountId/tenantId are captured.
      const contactPayloadForDiff =
        this.provisioning.stripPasswordFromPartnerContactPayload(payload);
      // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
      // Obj.diff recurses into arrays/objects and would emit only the changed
      // fragment, which then overwrites the whole column on persist (silent
      // data loss, reproduced twice in production) — see
      // blueprint/harness-rules/persistence-integrity.md.
      const dataToUpdate = Obj.diffAtomic(contactPayloadForDiff, partnerContact);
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
