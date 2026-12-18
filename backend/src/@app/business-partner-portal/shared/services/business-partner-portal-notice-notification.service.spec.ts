// TDD for BusinessPartnerPortalNoticeNotificationService (T-132, PRD F13): emails the ACTIVE
// contacts of a legal entity that are SUBSCRIBED to a notice type.
//
// The contacts query is answered by a tiny in-test evaluator of the `where` the service sends
// (and/eq/contains over three fields), so each filter is proven by behaviour: drop one clause
// from the service's query and an ineligible contact receives the email. SQL translation of
// `contains` on a Postgres array is covered by core-back's own drizzle.criteria spec.

vi.mock(
  '@app/business-partner-portal/legal-entity-contact/application/get/business-partner-portal-get-legal-entity-contacts.service.js',
  () => ({
    BusinessPartnerPortalGetLegalEntityContactsService: class BusinessPartnerPortalGetLegalEntityContactsService {},
  }),
);

import { BusinessPartnerPortalGetLegalEntityContactsService } from '@app/business-partner-portal/legal-entity-contact/application/get/business-partner-portal-get-legal-entity-contacts.service.js';
import { BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_CONTACT_NOTIFICATION_TYPES } from '@app/business-partner-portal/legal-entity-contact/shared/index.js';
import { MjmlHandlebarsAdapter } from '@aurora/modules/mailer/index.js';
import {
  CoreGetFallbackLangService,
  CoreGetLangsService,
  type QueryStatement,
} from '@aurorajs.dev/core-back';
import { MAILER_OPTIONS, MailerService, TestMailbox } from '@nestjs-modules/mailer';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { I18nService } from 'nestjs-i18n';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BusinessPartnerPortalNoticeMail } from '../mails/business-partner-portal-notice.mail.js';
import {
  type BusinessPartnerPortalNoticeInvoice,
  BusinessPartnerPortalNoticeNotificationService,
} from './business-partner-portal-notice-notification.service.js';

const LEGAL_ENTITY_ID = 'le-1';
const OTHER_LEGAL_ENTITY_ID = 'le-2';
const LANG_ES = { id: 'lang-es', iso6392: 'es' };
const LANG_EN = { id: 'lang-en', iso6392: 'en' };

const invoice: BusinessPartnerPortalNoticeInvoice = {
  id: 'invoice-1',
  invoiceNumber: 'INV-2026-0042',
  supplierLegalName: 'Proveedor Uno S.L.',
  supplierTin: 'B12345678',
  invoiceDate: '2026-09-01',
  totalAmount: 1210.5,
  currencyCode: 'EUR',
};

interface ContactFixture {
  id: string;
  name: string;
  email: string;
  legalEntityId: string;
  isActive: boolean;
  langId: string | null;
  notificationTypes: string[] | null;
}

const contact = (overrides: Partial<ContactFixture> & { id: string }): ContactFixture => ({
  name: `Name ${overrides.id}`,
  email: `${overrides.id}@example.com`,
  legalEntityId: LEGAL_ENTITY_ID,
  isActive: true,
  langId: LANG_ES.id,
  notificationTypes: ['DUPLICATE_INVOICE'],
  ...overrides,
});

// Evaluates the only `where` shape the service is allowed to send: and[ {field: {eq|contains}} ].
const matches = (row: ContactFixture, where: any): boolean => {
  if (where.and) return where.and.every((clause: any) => matches(row, clause));
  return Object.entries(where).every(([field, operator]: [string, any]) => {
    const value = (row as any)[field];
    if ('eq' in operator) return value === operator.eq;
    if ('contains' in operator) {
      const needles: string[] = Array.isArray(operator.contains)
        ? operator.contains
        : [operator.contains];
      return Array.isArray(value) && needles.every((needle) => value.includes(needle));
    }
    throw new Error(`Unsupported operator in test evaluator: ${JSON.stringify(operator)}`);
  });
};

describe('BusinessPartnerPortalNoticeNotificationService', () => {
  let contacts: ContactFixture[];
  let getContactsService: { main: ReturnType<typeof vi.fn> };
  let mailer: { send: ReturnType<typeof vi.fn> };
  let langs: { get: ReturnType<typeof vi.fn> };
  let fallbackLang: { get: ReturnType<typeof vi.fn> };
  let loggerError: ReturnType<typeof vi.spyOn>;
  let service: BusinessPartnerPortalNoticeNotificationService;

  beforeEach(() => {
    contacts = [];
    getContactsService = {
      main: vi.fn(async (queryStatement: QueryStatement) =>
        contacts.filter((row) => matches(row, queryStatement.where)),
      ),
    };
    mailer = { send: vi.fn().mockResolvedValue(undefined) };
    langs = { get: vi.fn().mockResolvedValue([LANG_ES, LANG_EN]) };
    fallbackLang = { get: vi.fn().mockResolvedValue(LANG_ES) };
    loggerError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    service = new BusinessPartnerPortalNoticeNotificationService(
      getContactsService as unknown as BusinessPartnerPortalGetLegalEntityContactsService,
      mailer as unknown as MailerService,
      langs as unknown as CoreGetLangsService,
      fallbackLang as unknown as CoreGetFallbackLangService,
    );
  });

  const recipients = (): string[] =>
    mailer.send.mock.calls.map(([, options]) => options.to as string).sort();

  describe('recipient filter (AC1)', () => {
    it('sends only to active contacts of the legal entity subscribed to the notice type', async () => {
      contacts = [
        contact({ id: 'eligible-1' }),
        contact({ id: 'eligible-2', notificationTypes: ['SAP_SEND_ERROR', 'DUPLICATE_INVOICE'] }),
        contact({ id: 'inactive', isActive: false }),
        contact({ id: 'other-type', notificationTypes: ['SAP_SEND_ERROR'] }),
        contact({ id: 'no-subscriptions', notificationTypes: null }),
        contact({ id: 'empty-subscriptions', notificationTypes: [] }),
        contact({ id: 'other-entity', legalEntityId: OTHER_LEGAL_ENTITY_ID }),
      ];

      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'DUPLICATE_INVOICE',
        invoice,
      });

      expect(recipients()).toEqual(['eligible-1@example.com', 'eligible-2@example.com']);
    });

    it('asks the contacts query for the entity, the active flag and the notice type', async () => {
      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'HOLD_RELEASED',
        invoice,
      });

      expect(getContactsService.main).toHaveBeenCalledTimes(1);
      const [queryStatement] = getContactsService.main.mock.calls[0];
      expect(queryStatement.where.and).toEqual(
        expect.arrayContaining([
          { legalEntityId: { eq: LEGAL_ENTITY_ID } },
          { isActive: { eq: true } },
          { notificationTypes: { contains: ['HOLD_RELEASED'] } },
        ]),
      );
      expect(queryStatement.where.and).toHaveLength(3);
    });
  });

  describe('no subscribed contacts (AC2)', () => {
    it('resolves without sending and without logging an error', async () => {
      contacts = [contact({ id: 'other-type', notificationTypes: ['SAP_SEND_ERROR'] })];

      await expect(
        service.notify({
          legalEntityId: LEGAL_ENTITY_ID,
          noticeType: 'DUPLICATE_INVOICE',
          invoice,
        }),
      ).resolves.toBeUndefined();

      expect(mailer.send).not.toHaveBeenCalled();
      expect(loggerError).not.toHaveBeenCalled();
    });
  });

  describe('Mailer failure (AC3)', () => {
    it('does not throw to the caller, logs the failure and keeps sending to the other contacts', async () => {
      contacts = [contact({ id: 'fails' }), contact({ id: 'works' })];
      mailer.send.mockImplementation(async (_mail: unknown, options: { to: string }) => {
        if (options.to === 'fails@example.com') throw new Error('SMTP down');
      });

      await expect(
        service.notify({
          legalEntityId: LEGAL_ENTITY_ID,
          noticeType: 'DUPLICATE_INVOICE',
          invoice,
        }),
      ).resolves.toBeUndefined();

      expect(recipients()).toEqual(['fails@example.com', 'works@example.com']);
      expect(loggerError).toHaveBeenCalledTimes(1);
      expect(String(loggerError.mock.calls[0][0])).toContain('fails');
    });
  });

  describe('language and content (AC4)', () => {
    it('sends each contact the email in its own language, falling back when langId is null', async () => {
      contacts = [
        contact({ id: 'spanish', langId: LANG_ES.id }),
        contact({ id: 'english', langId: LANG_EN.id }),
        contact({ id: 'no-lang', langId: null }),
      ];

      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'DUPLICATE_INVOICE',
        invoice,
      });

      const sent = Object.fromEntries(
        mailer.send.mock.calls.map(([, options]) => [options.to, options]),
      );
      expect(sent['spanish@example.com'].data.lang).toBe('es');
      expect(sent['english@example.com'].data.lang).toBe('en');
      // The platform fallback is Spanish in this fixture, so 'es' can only come from it, never
      // from a hardcoded 'en' default.
      expect(sent['no-lang@example.com'].data.lang).toBe('es');
    });

    it('sends the mail class with the recipient and only the business data', async () => {
      contacts = [contact({ id: 'eligible', name: 'Ana', notificationTypes: ['SAP_SEND_ERROR'] })];

      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'SAP_SEND_ERROR',
        invoice,
      });

      expect(mailer.send).toHaveBeenCalledTimes(1);
      expect(mailer.send.mock.calls[0][0]).toBe(BusinessPartnerPortalNoticeMail);
      expect(mailer.send.mock.calls[0][1]).toEqual({
        to: 'eligible@example.com',
        data: { lang: 'es', contactName: 'Ana', noticeType: 'SAP_SEND_ERROR', invoice },
        idempotencyKey: expect.any(String),
      });
    });
  });

  describe('idempotency key', () => {
    const keysOf = (): string[] =>
      mailer.send.mock.calls.map(([, options]) => options.idempotencyKey);

    it('differs between two contacts of one notice and carries no e-mail address', async () => {
      contacts = [contact({ id: 'c1' }), contact({ id: 'c2' })];

      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'DUPLICATE_INVOICE',
        invoice,
      });

      const [first, second] = keysOf();
      expect(first).not.toBe(second);
      for (const key of keysOf()) expect(key).not.toContain('@');
    });

    it('differs between two notices raised for the same invoice and contact', async () => {
      contacts = [contact({ id: 'c1' })];

      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'DUPLICATE_INVOICE',
        invoice,
      });
      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'DUPLICATE_INVOICE',
        invoice,
      });

      const [first, second] = keysOf();
      expect(first).not.toBe(second);
    });

    it('identifies the invoice, or the legal entity when the notice has no invoice', async () => {
      contacts = [
        contact({
          id: 'c1',
          notificationTypes: ['DUPLICATE_INVOICE', 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION'],
        }),
      ];

      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'DUPLICATE_INVOICE',
        invoice,
      });
      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
      });

      const [withInvoice, withoutInvoice] = keysOf();
      expect(withInvoice.startsWith(`${invoice.id}:c1:`)).toBe(true);
      expect(withoutInvoice.startsWith(`${LEGAL_ENTITY_ID}:c1:`)).toBe(true);
    });
  });

  describe('notice without an invoice', () => {
    it('sends the notice with no invoice data', async () => {
      contacts = [
        contact({
          id: 'eligible',
          name: 'Ana',
          notificationTypes: ['INCOMPLETE_LEGAL_ENTITY_CONFIGURATION'],
        }),
      ];

      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
      });

      expect(mailer.send.mock.calls[0][0]).toBe(BusinessPartnerPortalNoticeMail);
      expect(mailer.send.mock.calls[0][1]).toEqual({
        to: 'eligible@example.com',
        data: {
          lang: 'es',
          contactName: 'Ana',
          noticeType: 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
          invoice: undefined,
        },
        idempotencyKey: expect.any(String),
      });
    });

    it('still filters recipients by legal entity, active flag and notice type', async () => {
      contacts = [
        contact({ id: 'eligible', notificationTypes: ['INCOMPLETE_LEGAL_ENTITY_CONFIGURATION'] }),
        contact({ id: 'other-type', notificationTypes: ['DUPLICATE_INVOICE'] }),
        contact({
          id: 'other-entity',
          legalEntityId: OTHER_LEGAL_ENTITY_ID,
          notificationTypes: ['INCOMPLETE_LEGAL_ENTITY_CONFIGURATION'],
        }),
      ];

      await service.notify({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
      });

      expect(recipients()).toEqual(['eligible@example.com']);
    });
  });
});

// Spec backend-mail-classes, "A notice sent again by a retry keeps its Message-ID". The real
// MailerService, the real mail class and a TestMailbox transport that times out once, with a retry
// policy of tiny backoff. TestMailbox records only the mails it accepts, so the retry shows as the
// notice arriving after the armed failure, carrying the Message-ID derived from the key.
describe('notice retried by the platform mailer', () => {
  const ETIMEDOUT = () => Object.assign(new Error('connection timed out'), { code: 'ETIMEDOUT' });
  const derivedMessageId = (key: string) =>
    `<${createHash('sha256').update(key).digest('hex').slice(0, 32)}@notices.test>`;
  let testMailbox: TestMailbox;
  let realMailer: MailerService;

  beforeEach(async () => {
    testMailbox = new TestMailbox();
    const moduleRef = await Test.createTestingModule({
      providers: [
        {
          provide: MAILER_OPTIONS,
          useValue: {
            transport: testMailbox,
            defaults: { from: 'avisos@notices.test' },
            retry: { attempts: 3, backoff: { delay: 1, jitter: 'none' } },
          },
        },
        MailerService,
        BusinessPartnerPortalNoticeMail,
        { provide: I18nService, useValue: { t: (key: string) => key } },
      ],
    }).compile();
    realMailer = moduleRef.get(MailerService);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  const buildService = (): BusinessPartnerPortalNoticeNotificationService =>
    new BusinessPartnerPortalNoticeNotificationService(
      {
        main: vi.fn().mockResolvedValue([contact({ id: 'c1' })]),
      } as unknown as BusinessPartnerPortalGetLegalEntityContactsService,
      realMailer,
      { get: vi.fn().mockResolvedValue([LANG_ES]) } as unknown as CoreGetLangsService,
      { get: vi.fn().mockResolvedValue(LANG_ES) } as unknown as CoreGetFallbackLangService,
    );

  it('delivers the notice after a timeout with the Message-ID derived from its key', async () => {
    const send = vi.spyOn(realMailer, 'send');
    testMailbox.failNext(ETIMEDOUT());

    await buildService().notify({
      legalEntityId: LEGAL_ENTITY_ID,
      noticeType: 'DUPLICATE_INVOICE',
      invoice,
    });

    const { idempotencyKey } = send.mock.calls[0][1] as { idempotencyKey: string };
    const delivered = testMailbox.assertSent({ to: 'c1@example.com' });
    expect(delivered.messageId).toBe(derivedMessageId(idempotencyKey));
    expect(delivered.mailable).toBe(BusinessPartnerPortalNoticeMail);
    expect(testMailbox.mails).toHaveLength(1);
  });

  it('gives a notice raised again for the same invoice and contact a new Message-ID', async () => {
    const service = buildService();
    const notice = {
      legalEntityId: LEGAL_ENTITY_ID,
      noticeType: 'DUPLICATE_INVOICE' as const,
      invoice,
    };

    await service.notify(notice);
    await service.notify(notice);

    const [first, second] = testMailbox.mails;
    expect(first.messageId).not.toBe(second.messageId);
  });

  // The contrast that gives the key its meaning: without a Message-ID the mailer cannot tell a
  // timed-out send from a delivered one, so it refuses to retry rather than risk a duplicate.
  it('does not retry a timed-out send that carries no key', async () => {
    testMailbox.failNext(ETIMEDOUT());

    await expect(
      realMailer.send(BusinessPartnerPortalNoticeMail, {
        to: 'c1@example.com',
        data: { lang: 'es', contactName: 'Ana', noticeType: 'DUPLICATE_INVOICE', invoice },
      }),
    ).rejects.toMatchObject({ code: 'ETIMEDOUT' });
    expect(testMailbox.mails).toHaveLength(0);
  });
});

// AC4, second half: the keys the service and the template resolve really exist, in both
// languages, with the same placeholders — a missing key would otherwise ship a raw key in the
// email (nestjs-i18n returns the key itself when it cannot resolve it).
describe('notice i18n catalog and template (AC4)', () => {
  const NOTICE_TYPES = BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_CONTACT_NOTIFICATION_TYPES;
  const srcDir = join(import.meta.dirname, '..', '..', '..', '..');
  const readCatalog = (lang: string): any =>
    JSON.parse(readFileSync(join(srcDir, 'i18n', lang, 'businessPartnerPortal.json'), 'utf8'));
  const catalogs = { es: readCatalog('es'), en: readCatalog('en') };
  const placeholders = (text: string): string[] =>
    [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

  const keysUsed = [
    ...NOTICE_TYPES.map((type) => `notice.subject.${type}`),
    ...NOTICE_TYPES.map((type) => `notice.body.${type}`),
    'notice.subjectWithoutInvoice.INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
    'notice.bodyWithoutInvoice.INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
    'notice.greeting',
    'notice.invoiceNumber',
    'notice.supplier',
    'notice.supplierTin',
    'notice.invoiceDate',
    'notice.totalAmount',
  ];
  const lookup = (catalog: any, path: string): unknown =>
    path.split('.').reduce((node, segment) => node?.[segment], catalog);

  it.each(keysUsed)('%s exists in es and en with the same placeholders', (path) => {
    const es = lookup(catalogs.es, path);
    const en = lookup(catalogs.en, path);
    expect(typeof es).toBe('string');
    expect(typeof en).toBe('string');
    expect(es).not.toBe('');
    expect(en).not.toBe('');
    expect(placeholders(es as string)).toEqual(placeholders(en as string));
  });

  it('every subject carries the invoice number placeholder the service passes', () => {
    for (const type of NOTICE_TYPES) {
      expect(placeholders(lookup(catalogs.es, `notice.subject.${type}`) as string)).toContain(
        'invoiceNumber',
      );
    }
  });

  it.each(['es', 'en'] as const)(
    'renders the real template in %s from the catalog',
    async (lang) => {
      const translate = (key: string, context: any): string => {
        const text = lookup(catalogs[lang], key.replace(/^businessPartnerPortal\./, ''));
        if (typeof text !== 'string') throw new Error(`Missing i18n key ${key}`);
        const args = context?.hash ?? {};
        return text.replace(/\{(\w+)\}/g, (_, name) => String(args[name]));
      };
      const adapter = new MjmlHandlebarsAdapter({ t: translate }, { inlineCssEnabled: false });
      const mailerOptions = {
        template: { dir: join(srcDir, 'assets', 'email', 'templates'), options: { strict: true } },
      };
      const mail: any = {
        data: {
          template: 'business-partner-portal-notice.mjml',
          context: {
            lang,
            contactName: 'Ana',
            bodyKey: 'businessPartnerPortal.notice.body.SAP_SEND_ERROR',
            invoice,
          },
        },
      };

      await new Promise<void>((resolve, reject) =>
        adapter.compile(mail, (error) => (error ? reject(error) : resolve()), mailerOptions as any),
      );

      const expectedBody = (lookup(catalogs[lang], 'notice.body.SAP_SEND_ERROR') as string).replace(
        /\{(\w+)\}/g,
        (_, name) => String((invoice as any)[name]),
      );
      expect(mail.data.html).toContain(expectedBody);
      expect(mail.data.html).toContain(
        (lookup(catalogs[lang], 'notice.greeting') as string).replace('{name}', 'Ana'),
      );
      expect(mail.data.html).toContain(invoice.invoiceNumber);
      expect(mail.data.html).toContain(invoice.supplierLegalName);
    },
  );

  it.each(['es', 'en'] as const)(
    'renders the real template in %s without an invoice: the body and no invoice table',
    async (lang) => {
      const translate = (key: string, context: any): string => {
        const text = lookup(catalogs[lang], key.replace(/^businessPartnerPortal\./, ''));
        if (typeof text !== 'string') throw new Error(`Missing i18n key ${key}`);
        const args = context?.hash ?? {};
        return text.replace(/\{(\w+)\}/g, (_, name) => String(args[name]));
      };
      const adapter = new MjmlHandlebarsAdapter({ t: translate }, { inlineCssEnabled: false });
      const mailerOptions = {
        template: { dir: join(srcDir, 'assets', 'email', 'templates'), options: { strict: true } },
      };
      const mail: any = {
        data: {
          template: 'business-partner-portal-notice.mjml',
          context: {
            lang,
            contactName: 'Ana',
            bodyKey:
              'businessPartnerPortal.notice.bodyWithoutInvoice.INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
            invoice: null,
          },
        },
      };

      await new Promise<void>((resolve, reject) =>
        adapter.compile(mail, (error) => (error ? reject(error) : resolve()), mailerOptions as any),
      );

      expect(mail.data.html).toContain(
        lookup(
          catalogs[lang],
          'notice.bodyWithoutInvoice.INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
        ) as string,
      );
      expect(mail.data.html).toContain(
        (lookup(catalogs[lang], 'notice.greeting') as string).replace('{name}', 'Ana'),
      );
      expect(mail.data.html).not.toContain(
        lookup(catalogs[lang], 'notice.invoiceNumber') as string,
      );
    },
  );
});
