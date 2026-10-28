/**
 * TDD spec for the mailbox list columns (add-tools-mailbox-catalog, 8.3):
 * one status column showing the worse of the two directions.
 */
import { type ToolsMailbox } from '@src/src/app/aurora.types';
import { getMailboxStandaloneColumns } from './mailbox.columns';

describe('getMailboxStandaloneColumns — status column (TDD 8.3)', () => {
  const columns = getMailboxStandaloneColumns();
  const statusColumn = columns.find((c) => c.id === 'status');

  const valueOf = (row: Partial<ToolsMailbox>) =>
    (statusColumn as unknown as { accessorFn: (r: ToolsMailbox) => unknown }).accessorFn(
      row as ToolsMailbox,
    );

  it('has a single status column and no per-direction status columns', () => {
    expect(statusColumn).toBeDefined();
    expect(columns.find((c) => c.id === 'inboundStatus')).toBeUndefined();
    expect(columns.find((c) => c.id === 'outboundStatus')).toBeUndefined();
  });

  it('its value is the worse of the two statuses', () => {
    expect(
      valueOf({ inboundStatus: 'VERIFIED', outboundStatus: 'CONNECTION_ERROR' } as never),
    ).toBe('CONNECTION_ERROR');
    expect(valueOf({ inboundStatus: 'VERIFIED', outboundStatus: 'CONFIGURED' } as never)).toBe(
      'CONFIGURED',
    );
  });

  it('its value is empty when no direction is configured', () => {
    expect(valueOf({ inboundStatus: null, outboundStatus: null })).toBeNull();
  });

  it('is not sortable: it is derived, the server cannot order by it', () => {
    expect(statusColumn?.sortable).not.toBe(true);
    expect(statusColumn?.enableSorting).toBe(false);
  });
});

describe('getMailboxStandaloneColumns — default order', () => {
  it('shows name, status, address, sender name, inbound and outbound provider first', () => {
    expect(getMailboxStandaloneColumns().map((c) => c.id)).toEqual([
      'name',
      'status',
      'address',
      'senderName',
      'inboundProvider',
      'outboundProvider',
      'rowId',
    ]);
  });
});
