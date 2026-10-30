// TDD for BusinessPartnerPortalPartnerContactAccountUpdatedListener: a profile change on the
// IamAccount (email / name / surname) flows back to the linked partner-contact.
//
// The last test wires the listener to a REAL EventEmitter2: a mocked bus would not notice a wrong
// event name in the decorator.

vi.mock(
  '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service.js',
  () => ({
    BusinessPartnerPortalGetPartnerContactsService: class BusinessPartnerPortalGetPartnerContactsService {},
  }),
);
vi.mock(
  '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contact-by-id.service.js',
  () => ({
    BusinessPartnerPortalUpdatePartnerContactByIdService: class BusinessPartnerPortalUpdatePartnerContactByIdService {},
  }),
);

import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contact-by-id.service.js';
import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { BusinessPartnerPortalPartnerContactAccountUpdatedListener } from './business-partner-portal-partner-contact-account-updated.listener.js';

const ACCOUNT_ID = 'account-1';

const storedContact = {
  id: 'contact-1',
  accountId: ACCOUNT_ID,
  email: 'ana@example.com',
  firstName: 'Ana',
  lastName: 'García',
};

const event = (payload: Record<string, unknown>) =>
  ({
    payload: { id: ACCOUNT_ID, ...payload },
    meta: { timestamp: '2026-10-20T00:00:00.000Z' },
  }) as unknown as Parameters<BusinessPartnerPortalPartnerContactAccountUpdatedListener['main']>[0];

describe('BusinessPartnerPortalPartnerContactAccountUpdatedListener', () => {
  let moduleRef: TestingModule;
  let listener: BusinessPartnerPortalPartnerContactAccountUpdatedListener;
  let getContacts: { main: ReturnType<typeof vi.fn> };
  let updateContact: { main: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    getContacts = { main: vi.fn().mockResolvedValue([storedContact]) };
    updateContact = { main: vi.fn().mockResolvedValue(undefined) };

    moduleRef = await Test.createTestingModule({
      imports: [EventEmitterModule.forRoot()],
      providers: [
        BusinessPartnerPortalPartnerContactAccountUpdatedListener,
        { provide: BusinessPartnerPortalGetPartnerContactsService, useValue: getContacts },
        { provide: BusinessPartnerPortalUpdatePartnerContactByIdService, useValue: updateContact },
      ],
    }).compile();
    await moduleRef.init();

    listener = moduleRef.get(BusinessPartnerPortalPartnerContactAccountUpdatedListener);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('looks the contact up by the account id of the event', async () => {
    await listener.main(
      event({ email: 'ana@example.com', user: { name: 'Ana', surname: 'García' } }),
    );

    expect(getContacts.main).toHaveBeenCalledWith({ where: { accountId: { eq: ACCOUNT_ID } } });
  });

  it('writes the new email to the contact', async () => {
    await listener.main(
      event({ email: 'ana.new@example.com', user: { name: 'Ana', surname: 'García' } }),
    );

    expect(updateContact.main).toHaveBeenCalledTimes(1);
    expect(updateContact.main).toHaveBeenCalledWith({
      id: 'contact-1',
      email: 'ana.new@example.com',
    });
  });

  it('writes the new first name and last name to the contact', async () => {
    await listener.main(
      event({ email: 'ana@example.com', user: { name: 'Anna', surname: 'Pérez' } }),
    );

    expect(updateContact.main).toHaveBeenCalledWith({
      id: 'contact-1',
      firstName: 'Anna',
      lastName: 'Pérez',
    });
  });

  it('does not write when the payload equals the stored contact', async () => {
    await listener.main(
      event({ email: 'ana@example.com', user: { name: 'Ana', surname: 'García' } }),
    );

    expect(updateContact.main).not.toHaveBeenCalled();
  });

  it('does not write when no contact is linked to the account', async () => {
    getContacts.main.mockResolvedValue([]);

    await listener.main(event({ email: 'other@example.com', user: { name: 'X', surname: 'Y' } }));

    expect(updateContact.main).not.toHaveBeenCalled();
  });

  it('leaves names untouched when the payload has no user', async () => {
    await listener.main(event({ email: 'ana.new@example.com' }));

    expect(updateContact.main).toHaveBeenCalledWith({
      id: 'contact-1',
      email: 'ana.new@example.com',
    });
  });

  it.each([null, undefined, '', '   '])('does not overwrite lastName with %j', async (surname) => {
    await listener.main(event({ email: 'ana@example.com', user: { name: 'Ana', surname } }));

    expect(updateContact.main).not.toHaveBeenCalled();
  });

  it('subscribes to the exact `iam.account.updated` event name', async () => {
    const emitter = moduleRef.get(EventEmitter2);

    await emitter.emitAsync(
      'iam.account.updated',
      event({ email: 'bus@example.com', user: { name: 'Ana', surname: 'García' } }),
    );

    expect(updateContact.main).toHaveBeenCalledWith({ id: 'contact-1', email: 'bus@example.com' });
  });
});
