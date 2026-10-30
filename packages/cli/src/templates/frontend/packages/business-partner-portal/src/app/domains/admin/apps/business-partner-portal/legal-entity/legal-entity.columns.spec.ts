import {
  ToolsMailboxInboundStatusEnum,
  type BusinessPartnerPortalLegalEntity,
} from '@src/src/app/aurora.types';
import { getLegalEntityStandaloneColumns } from './legal-entity.columns';

type AccessorColumn = { id?: string; accessorFn?: (row: unknown, index: number) => unknown };

const column = (id: string): AccessorColumn => {
  const found = (getLegalEntityStandaloneColumns() as AccessorColumn[]).find((c) => c.id === id);
  if (!found) throw new Error(`column ${id} not found`);
  return found;
};

const legalEntity = (overrides: Partial<BusinessPartnerPortalLegalEntity>) =>
  ({
    externalId: '1000',
    mailboxId: 'mailbox-1',
    ...overrides,
  }) as BusinessPartnerPortalLegalEntity;

describe('legal entity columns', () => {
  it('no longer offers the mailbox connection fields', () => {
    const ids = getLegalEntityStandaloneColumns().map((c) => (c as AccessorColumn).id);

    expect(ids).not.toContain('mailboxProvider');
    expect(ids).not.toContain('mailboxAddress');
    expect(ids).not.toContain('mailboxCredentials');
  });

  it('shows the linked mailbox by its name, loaded through the mailbox relation', () => {
    const mailboxColumn = getLegalEntityStandaloneColumns().find(
      (c) => (c as AccessorColumn).id === 'mailbox.name',
    ) as AccessorColumn & { relation?: { association: string } };

    expect(mailboxColumn.relation).toEqual({ association: 'mailbox' });
    expect(
      mailboxColumn.accessorFn?.(legalEntity({ mailbox: { name: 'Invoices' } as never }), 0),
    ).toBe('Invoices');
  });

  describe('isConfigurationComplete column (derived, not stored)', () => {
    const accessor = column('isConfigurationComplete').accessorFn!;

    it('is true with an externalId and a VERIFIED mailbox', () => {
      const row = legalEntity({
        mailbox: { inboundStatus: ToolsMailboxInboundStatusEnum.VERIFIED } as never,
      });

      expect(accessor(row, 0)).toBe(true);
    });

    it('is false when the linked mailbox is in CONNECTION_ERROR', () => {
      const row = legalEntity({
        mailbox: { inboundStatus: ToolsMailboxInboundStatusEnum.CONNECTION_ERROR } as never,
      });

      expect(accessor(row, 0)).toBe(false);
    });

    it('is false without an externalId or without a mailbox', () => {
      const verified = { inboundStatus: ToolsMailboxInboundStatusEnum.VERIFIED } as never;

      expect(accessor(legalEntity({ externalId: null, mailbox: verified }), 0)).toBe(false);
      expect(accessor(legalEntity({ mailboxId: null, mailbox: null }), 0)).toBe(false);
    });
  });
});
