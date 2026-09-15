/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D1/D5/D6/D7 — atomic IamAccount+IamUser
 * provisioning + isPrincipal uniqueness on create; add-bpp-iam-provisioning,
 * task 3.3). Mirrors HubCreateAppHandler's transaction pattern.
 * `payload.isUser` governs whether an account is provisioned (D6);
 * `payload.password` (task 3.1's `extend input` —
 * business-partner-portal-partner-contact-credentials.graphql) is transient
 * and never persisted as a partner-contact column. D7's uniqueness guard
 * applies here too — a NEW contact created with isPrincipal=true SHALL be
 * rejected the same way an update would be.
 *
 * `IamCreateAccountHandler`'s permission-escalation guard (invoked via
 * IIamAccountProvisioner.provision) requires the CALLER's IamAccount, threaded
 * here via `handlerMeta.currentAccount` — set by the resolver/controller's
 * `@CurrentAccount()` param (mirrors
 * @app/reporting/report-favorite/application/create/reporting-create-report-favorite.handler.ts).
 *
 * Security-gate follow-up (F1/F2/F3): `provisionAccountForPartnerContactCreate`
 * now ALWAYS runs (not gated by `payload.isUser`) — it owns `payload.tenantId`
 * (forced from the parent business partner, F2) and `payload.accountId`
 * (forced to null when isUser=false, F1) unconditionally. `password` is
 * stripped from the payload (via `stripPasswordFromPartnerContactPayload`,
 * F3) before it ever reaches `createService.main()`.
 */
import {
  BusinessPartnerPortalCreatePartnerContactInput,
  BusinessPartnerPortalPartnerContact,
  IamAccount,
} from '@api/graphql';
import { BusinessPartnerPortalCreatePartnerContactService } from '@app/business-partner-portal/partner-contact/application/create/business-partner-portal-create-partner-contact.service';
import { BusinessPartnerPortalFindPartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/find/business-partner-portal-find-partner-contact-by-id.service';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service';
import { ApplySchema, DRIZZLE_CONNECTION, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface BppTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

@Injectable()
export class BusinessPartnerPortalCreatePartnerContactHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePartnerContactService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerContactByIdService,
    /* #region customizations */
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BppTransactionalConnection,
    private readonly provisioning: BusinessPartnerPortalIamProvisioningService,
    /* #endregion customizations */
  ) {}

  @EmitEvent('businessPartnerPortal.partnerContact.created')
  @ApplySchema({ schema: BusinessPartnerPortalPartnerContactFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreatePartnerContactInput,
    handlerMeta?: HandlerMeta & { currentAccount?: IamAccount },
  ): Promise<BusinessPartnerPortalPartnerContact> {
    /* #region customizations */
    const currentAccount = handlerMeta?.currentAccount;
    const password = payload.password;

    if (payload.isUser && !currentAccount) {
      throw new UnauthorizedException(
        '[BusinessPartnerPortalCreatePartnerContact] Authenticated account is required to provision portal access. Ensure the endpoint carries @CurrentAccount().',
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

      // 1. D7 — reject a conflicting principal BEFORE any write. No
      //    excludeContactId: this is a brand-new contact.
      await this.provisioning.assertPrincipalUniqueness(
        payload.businessPartnerId,
        payload.isPrincipal,
        undefined,
        txMeta.repositoryOptions ?? {},
      );

      // 2. F1/F2/D6 — ALWAYS runs: forces payload.tenantId from the parent
      //    business partner (F2) and payload.accountId (F1), provisioning
      //    the account only when isUser=true (D6). Mutates payload in place.
      await this.provisioning.provisionAccountForPartnerContactCreate(
        payload,
        password,
        currentAccount as IamAccount,
        txMeta.repositoryOptions ?? {},
      );

      // 3. F3 — strip the transient password BEFORE persisting. Must run
      //    AFTER step 2, whose mutations (tenantId/accountId) must survive.
      const contactPayload = this.provisioning.stripPasswordFromPartnerContactPayload(payload);
      await this.createService.main(contactPayload, txMeta);
    });
    /* #endregion customizations */

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
