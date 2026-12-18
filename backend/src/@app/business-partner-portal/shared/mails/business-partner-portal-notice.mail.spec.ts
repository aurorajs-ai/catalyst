import { BusinessPartnerPortalModule } from '@api/business-partner-portal/business-partner-portal.module.js';
import { Test } from '@nestjs/testing';
import { I18nService } from 'nestjs-i18n';
import type { Mock } from 'vitest';
import type { BusinessPartnerPortalNoticeInvoice } from '../services/business-partner-portal-notice-notification.service.js';
import { BusinessPartnerPortalNoticeMail } from './business-partner-portal-notice.mail.js';

const invoice: BusinessPartnerPortalNoticeInvoice = {
  invoiceNumber: 'INV-2026-0042',
  supplierLegalName: 'Proveedor Uno S.L.',
  supplierTin: 'B12345678',
  invoiceDate: '2026-09-01',
  totalAmount: 1210.5,
  currencyCode: 'EUR',
};

describe('BusinessPartnerPortalNoticeMail', () => {
  let i18n: { t: Mock };
  let mail: BusinessPartnerPortalNoticeMail;

  beforeEach(() => {
    i18n = { t: vi.fn((key: string, options: { lang: string }) => `${options.lang}|${key}`) };
    mail = new BusinessPartnerPortalNoticeMail(i18n as unknown as I18nService);
  });

  it('renders an invoice notice: translated subject with the invoice number, body key and invoice', () => {
    const content = mail.render({
      lang: 'es',
      contactName: 'Ana',
      noticeType: 'SAP_SEND_ERROR',
      invoice,
    });

    expect(content.subject).toBe('es|businessPartnerPortal.notice.subject.SAP_SEND_ERROR');
    expect(i18n.t).toHaveBeenCalledWith('businessPartnerPortal.notice.subject.SAP_SEND_ERROR', {
      lang: 'es',
      args: { invoiceNumber: 'INV-2026-0042' },
    });
    // The Handlebars adapter defaults a bare name to `.hbs`: the extension is part of the contract.
    expect(content.template).toBe('business-partner-portal-notice.mjml');
    expect(content.context).toEqual({
      lang: 'es',
      contactName: 'Ana',
      bodyKey: 'businessPartnerPortal.notice.body.SAP_SEND_ERROR',
      invoice,
    });
  });

  it('renders a notice without an invoice: the WithoutInvoice keys and no invoice', () => {
    const content = mail.render({
      lang: 'en',
      contactName: 'Ana',
      noticeType: 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
    });

    expect(content.subject).toBe(
      'en|businessPartnerPortal.notice.subjectWithoutInvoice.INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
    );
    expect(i18n.t).toHaveBeenCalledWith(
      'businessPartnerPortal.notice.subjectWithoutInvoice.INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
      { lang: 'en', args: {} },
    );
    expect(content.template).toBe('business-partner-portal-notice.mjml');
    expect(content.context).toEqual({
      lang: 'en',
      contactName: 'Ana',
      bodyKey:
        'businessPartnerPortal.notice.bodyWithoutInvoice.INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
      invoice: null,
    });
  });

  // A mail class is registered as a provider so a missing dependency fails the boot, not the
  // first send.
  it('fails to compile, naming the mail class and the dependency, when I18nService is not provided', async () => {
    await expect(
      Test.createTestingModule({ providers: [BusinessPartnerPortalNoticeMail] }).compile(),
    ).rejects.toThrow(/BusinessPartnerPortalNoticeMail[\s\S]*I18nService/);
  });

  it('compiles once I18nService is provided', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalNoticeMail,
        { provide: I18nService, useValue: { t: vi.fn() } },
      ],
    }).compile();

    expect(moduleRef.get(BusinessPartnerPortalNoticeMail)).toBeInstanceOf(
      BusinessPartnerPortalNoticeMail,
    );
  });

  // Mailer 4 would build an unregistered class at the first send, which for the notice runs in a
  // worker: only this registration makes a missing dependency fail the boot.
  it('is registered as a provider of the business-partner-portal module', () => {
    expect(Reflect.getMetadata('providers', BusinessPartnerPortalModule)).toContain(
      BusinessPartnerPortalNoticeMail,
    );
  });
});
