// Deep import, NOT the '@app/business-partner-portal/legal-entity-contact' barrel: same
// self-referencing-cycle reasoning as BusinessPartnerPortalIamProvisioningService — this service
// is consumed by invoice flows of the same BC, and entering a module barrel from `shared/` risks
// leaving an injected class `undefined` in constructor metadata at real AppModule boot.
import { BusinessPartnerPortalGetLegalEntityContactsService } from '@app/business-partner-portal/legal-entity-contact/application/get/business-partner-portal-get-legal-entity-contacts.service.js';
import { type BusinessPartnerPortalLegalEntityContactNotificationType } from '@app/business-partner-portal/legal-entity-contact/shared/index.js';
import { CoreGetFallbackLangService, CoreGetLangsService } from '@aurorajs.dev/core-back';
import { MailerService } from '@nestjs-modules/mailer';
import { Injectable, Logger } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';

/** What a notice email shows about the invoice that raised it. */
export interface BusinessPartnerPortalNoticeInvoice {
  invoiceNumber: string;
  supplierLegalName: string | null;
  supplierTin: string | null;
  // Both are read from the document and can be missing: the invoice is then in review for that.
  invoiceDate: string | null;
  totalAmount: number;
  currencyCode: string | null;
}

export interface BusinessPartnerPortalNoticeNotification {
  legalEntityId: string;
  noticeType: BusinessPartnerPortalLegalEntityContactNotificationType;
  // Absent for a notice that is not about one invoice (a mailbox that cannot be read): the email
  // then uses the `...WithoutInvoice` catalog keys and shows no invoice table.
  invoice?: BusinessPartnerPortalNoticeInvoice;
}

/**
 * Emails a notice (PRD F13) to every active contact of a legal entity subscribed to the notice
 * type — one email per contact, in that contact's language. The caller is an invoice operation:
 * a delivery failure is logged and swallowed so it can never roll that operation back.
 */
@Injectable()
export class BusinessPartnerPortalNoticeNotificationService {
  private readonly logger = new Logger(BusinessPartnerPortalNoticeNotificationService.name);

  constructor(
    private readonly getLegalEntityContactsService: BusinessPartnerPortalGetLegalEntityContactsService,
    private readonly mailerService: MailerService,
    private readonly i18nService: I18nService,
    private readonly getLangsService: CoreGetLangsService,
    private readonly getFallbackLangService: CoreGetFallbackLangService,
  ) {}

  async notify({
    legalEntityId,
    noticeType,
    invoice,
  }: BusinessPartnerPortalNoticeNotification): Promise<void> {
    const contacts = await this.getLegalEntityContactsService.main({
      where: {
        and: [
          { legalEntityId: { eq: legalEntityId } },
          { isActive: { eq: true } },
          { notificationTypes: { contains: [noticeType] } },
        ],
      },
    });
    if (contacts.length === 0) return;

    const langs = await this.getLangsService.get<{ id: string; iso6392: string }>();
    const fallbackLang = await this.getFallbackLangService.get<{ iso6392: string }>();

    const subjectKey = invoice
      ? `businessPartnerPortal.notice.subject.${noticeType}`
      : `businessPartnerPortal.notice.subjectWithoutInvoice.${noticeType}`;
    const bodyKey = invoice
      ? `businessPartnerPortal.notice.body.${noticeType}`
      : `businessPartnerPortal.notice.bodyWithoutInvoice.${noticeType}`;

    for (const contact of contacts) {
      const lang =
        langs.find((candidate) => candidate.id === contact.langId)?.iso6392 ?? fallbackLang.iso6392;

      try {
        await this.mailerService.sendMail({
          to: contact.email,
          subject: this.i18nService.t(subjectKey, {
            lang,
            args: invoice ? { invoiceNumber: invoice.invoiceNumber } : {},
          }),
          // The Handlebars adapter defaults a bare name to `.hbs`; the extension must be explicit.
          template: 'business-partner-portal-notice.mjml',
          context: {
            lang,
            contactName: contact.name,
            bodyKey,
            invoice: invoice ?? null,
          },
        });
      } catch (error) {
        this.logger.error(
          `Notice ${noticeType} for ${invoice ? `invoice ${invoice.invoiceNumber}` : `legal entity ${legalEntityId}`} was not delivered to contact ${contact.id}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }
}
