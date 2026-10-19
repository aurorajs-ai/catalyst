import { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import type { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from './business-partner-portal-purchase-invoice-header-state-mover.service.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;
const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE;

export interface BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserInput {
  invoiceId: string;
  /** `true` when the hold expired (the queue job), `false` when a person releases it. */
  isAutomatic: boolean;
  account?: AuthenticatedAccount | null;
  handlerMeta?: HandlerMeta;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserResult {
  isReleased: boolean;
  invoice: BusinessPartnerPortalPurchaseInvoiceHeader | null;
}

/**
 * Releases a held invoice: `HELD -> READY_TO_SEND` and then the `HOLD_RELEASED` notice, after the
 * move commits. Both releases run it: the delayed job when the hold days pass (automatic) and the
 * `releaseHold` operation (manual).
 *
 * The guard reads the STORED state. An invoice no longer held was already released, so the job that
 * fires afterwards finds nothing to do and the release happens, and is announced, only once.
 * Automatic mode skips silently; manual mode tells the person with a 409.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly stateMoverService: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly noticeService: BusinessPartnerPortalNoticeNotificationService,
  ) {}

  async main({
    invoiceId,
    isAutomatic,
    account,
    handlerMeta,
  }: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserInput): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserResult> {
    const invoice = await this.findByIdService.main(invoiceId, {}, handlerMeta);

    if (!invoice) {
      if (isAutomatic) return { isReleased: false, invoice: null };

      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${invoiceId}, not found`,
      );
    }

    const held = await this.stateReader.findStateByCode(ENTITY_TYPE, STATE.HELD);

    if (invoice.stateId !== held?.id) {
      if (isAutomatic) return { isReleased: false, invoice };

      // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${invoiceId} is not in the ${STATE.HELD} state and cannot be released`,
        translation: 'business-partner-portal.error.purchaseInvoiceNotHeld',
      });
    }

    const readyToSend = await this.stateReader.findStateByCode(ENTITY_TYPE, STATE.READY_TO_SEND);

    if (!readyToSend) {
      throw new Error(
        `State "${STATE.READY_TO_SEND}" is not configured for purchase invoices: invoice ${invoiceId} cannot be released`,
      );
    }

    // Manual mode carries the current account so the transition roles are checked.
    const { invoice: released } = await this.stateMoverService.main({
      invoiceId,
      toStateId: readyToSend.id,
      isAutomatic,
      account: isAutomatic ? null : (account ?? null),
      handlerMeta,
    });

    if (released.legalEntityId) {
      await this.noticeService.notify({
        legalEntityId: released.legalEntityId,
        noticeType: 'HOLD_RELEASED',
        invoice: {
          invoiceNumber: released.invoiceNumber,
          supplierLegalName: released.supplierLegalName ?? null,
          supplierTin: released.supplierTin ?? null,
          invoiceDate: released.invoiceDate ?? null,
          totalAmount: released.totalAmount,
          currencyCode: released.currencyCode ?? null,
        },
      });
    }

    return { isReleased: true, invoice: released };
  }
}
