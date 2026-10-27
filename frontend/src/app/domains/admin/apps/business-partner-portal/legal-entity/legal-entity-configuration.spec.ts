import { ToolsMailboxInboundStatusEnum } from '@src/src/app/aurora.types';
import { legalEntityConfigurationIssues } from './legal-entity-configuration';

const complete = {
  externalId: '1000',
  mailboxId: 'mailbox-1',
  mailbox: { inboundStatus: ToolsMailboxInboundStatusEnum.VERIFIED },
};

describe('legalEntityConfigurationIssues', () => {
  it('is empty (complete) with an externalId and a mailbox that is CONFIGURED or VERIFIED', () => {
    expect(legalEntityConfigurationIssues(complete)).toEqual([]);
    expect(
      legalEntityConfigurationIssues({
        ...complete,
        mailbox: { inboundStatus: ToolsMailboxInboundStatusEnum.CONFIGURED },
      }),
    ).toEqual([]);
  });

  it('names a missing externalId', () => {
    expect(legalEntityConfigurationIssues({ ...complete, externalId: null })).toEqual([
      'EXTERNAL_ID_MISSING',
    ]);
  });

  it('names a missing mailbox link, and reports nothing about a mailbox it does not have', () => {
    expect(legalEntityConfigurationIssues({ ...complete, mailboxId: null, mailbox: null })).toEqual(
      ['MAILBOX_NOT_LINKED'],
    );
  });

  it('names a mailbox in CONNECTION_ERROR', () => {
    expect(
      legalEntityConfigurationIssues({
        ...complete,
        mailbox: { inboundStatus: ToolsMailboxInboundStatusEnum.CONNECTION_ERROR },
      }),
    ).toEqual(['MAILBOX_CONNECTION_ERROR']);
  });

  it('names a mailbox with no inbound status (inbound not configured)', () => {
    expect(
      legalEntityConfigurationIssues({ ...complete, mailbox: { inboundStatus: null } }),
    ).toEqual(['MAILBOX_NOT_CONFIGURED']);
  });

  it('lists every failing piece', () => {
    expect(
      legalEntityConfigurationIssues({ externalId: '', mailboxId: null, mailbox: null }),
    ).toEqual(['EXTERNAL_ID_MISSING', 'MAILBOX_NOT_LINKED']);
  });
});
