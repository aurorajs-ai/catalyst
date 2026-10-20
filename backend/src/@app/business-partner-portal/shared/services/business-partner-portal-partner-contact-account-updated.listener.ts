import type { BusinessPartnerPortalPartnerContact, IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contact-by-id.service.js';
import { Obj } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

// Typed locally: importing the `iam` event contract from `@app/iam` is a cross-BC import.
interface IamAccountUpdatedDomainEvent {
  payload: IamAccount | IamAccount[];
  meta: Record<string, unknown>;
}

const presentOrUndefined = (value: string | null | undefined): string | undefined =>
  value?.trim() ? value : undefined;

/**
 * Keeps the partner-contact aligned with its IamAccount in the profile -> contact direction: when
 * a user edits email / first name / last name from their profile, the linked contact follows.
 * The opposite direction (contact -> account) lives in `BusinessPartnerPortalIamProvisioningService`.
 *
 * Values come from the event payload only (the event can fire inside an uncommitted transaction,
 * so re-reading the account could return stale data). A missing or blank value leaves that
 * contact field untouched. Only `iamUpdateMeAccount` (the profile) re-reads the account with its
 * `user`; other emitters carry no names, so they can sync the email only.
 *
 * No loop: the write goes through the update SERVICE, which neither syncs back to IAM nor emits an
 * event. When the portal itself caused the event (contact -> account, BR-BPP-003), it fires inside
 * the portal's still-open transaction, before the contact row is written: this listener reads the
 * committed (old) contact and writes the same values that transaction is about to write.
 *
 * Fire-and-forget: the event loader logs a failure and never reaches the IAM operation, so there
 * is no `try/catch` here.
 *
 * @rule BR-BPP-006
 */
@Injectable()
export class BusinessPartnerPortalPartnerContactAccountUpdatedListener {
  constructor(
    private readonly getPartnerContactsService: BusinessPartnerPortalGetPartnerContactsService,
    private readonly updatePartnerContactByIdService: BusinessPartnerPortalUpdatePartnerContactByIdService,
  ) {}

  @OnEvent('iam.account.updated')
  async main(event: IamAccountUpdatedDomainEvent): Promise<void> {
    const accounts = Array.isArray(event.payload) ? event.payload : [event.payload];

    for (const account of accounts) {
      await this.syncContact(account);
    }
  }

  private async syncContact(account: IamAccount): Promise<void> {
    const [contact] = await this.getPartnerContactsService.main({
      where: { accountId: { eq: account.id } },
    });
    if (!contact) return;

    // diffAtomic emits every key of the candidate that differs, `undefined` included: drop the
    // absent ones so they are never written.
    const email = presentOrUndefined(account.email);
    const firstName = presentOrUndefined(account.user?.name);
    const lastName = presentOrUndefined(account.user?.surname);
    const candidate: Partial<BusinessPartnerPortalPartnerContact> = {
      ...(email !== undefined && { email }),
      ...(firstName !== undefined && { firstName }),
      ...(lastName !== undefined && { lastName }),
    };

    // HR-PERSISTENCE-001: Obj.diffAtomic, never Obj.diff, for a persistence delta.
    const delta = Obj.diffAtomic(candidate, contact);
    if (Object.keys(delta).length === 0) return;

    await this.updatePartnerContactByIdService.main({ id: contact.id, ...delta });
  }
}
