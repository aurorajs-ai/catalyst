import type { BusinessPartnerPortalLegalEntityContactNotificationType } from '@app/business-partner-portal/legal-entity-contact/shared/index.js';
import type { Mailable, MailableContent } from '@nestjs-modules/mailer';
import { Injectable } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';
import type { BusinessPartnerPortalNoticeInvoice } from '../services/business-partner-portal-notice-notification.service.js';

export interface BusinessPartnerPortalNoticeMailData {
  // iso6392 of the contact: a fact of the recipient, resolved by the sender.
  lang: string;
  contactName: string;
  noticeType: BusinessPartnerPortalLegalEntityContactNotificationType;
  // Absent for a notice that is not about one invoice: the `...WithoutInvoice` catalog keys apply
  // and the template shows no invoice table.
  invoice?: BusinessPartnerPortalNoticeInvoice;
}

/**
 * The notice mail (PRD F13) sent to the contacts of a legal entity. Sent by class from several
 * flows of the bounded context, hence its place under `shared/mails/`.
 */
@Injectable()
export class BusinessPartnerPortalNoticeMail implements Mailable<BusinessPartnerPortalNoticeMailData> {
  constructor(private readonly i18nService: I18nService) {}

  render({
    lang,
    contactName,
    noticeType,
    invoice,
  }: BusinessPartnerPortalNoticeMailData): MailableContent {
    const subjectKey = invoice
      ? `businessPartnerPortal.notice.subject.${noticeType}`
      : `businessPartnerPortal.notice.subjectWithoutInvoice.${noticeType}`;
    const bodyKey = invoice
      ? `businessPartnerPortal.notice.body.${noticeType}`
      : `businessPartnerPortal.notice.bodyWithoutInvoice.${noticeType}`;

    return {
      subject: this.i18nService.t(subjectKey, {
        lang,
        args: invoice ? { invoiceNumber: invoice.invoiceNumber } : {},
      }),
      // The Handlebars adapter defaults a bare name to `.hbs`; the extension must be explicit.
      template: 'business-partner-portal-notice.mjml',
      context: { lang, contactName, bodyKey, invoice: invoice ?? null },
    };
  }
}
