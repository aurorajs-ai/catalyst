/**
 * TDD spec for the mailbox status helpers (add-tools-mailbox-catalog, 8.3).
 * The list shows ONE status: the worse of the inbound and outbound ones.
 */
import { mailboxStatusBadgeVariant, worseMailboxStatus } from './mailbox.status';

describe('worseMailboxStatus', () => {
  it('returns null when neither direction is configured', () => {
    expect(worseMailboxStatus(null, null)).toBeNull();
    expect(worseMailboxStatus(undefined, undefined)).toBeNull();
  });

  it('ignores a direction that is not configured', () => {
    expect(worseMailboxStatus('VERIFIED', null)).toBe('VERIFIED');
    expect(worseMailboxStatus(null, 'CONFIGURED')).toBe('CONFIGURED');
  });

  it('CONNECTION_ERROR beats everything, in either direction', () => {
    expect(worseMailboxStatus('CONNECTION_ERROR', 'VERIFIED')).toBe('CONNECTION_ERROR');
    expect(worseMailboxStatus('CONFIGURED', 'CONNECTION_ERROR')).toBe('CONNECTION_ERROR');
  });

  it('CONFIGURED (untested) is worse than VERIFIED, in either direction', () => {
    expect(worseMailboxStatus('VERIFIED', 'CONFIGURED')).toBe('CONFIGURED');
    expect(worseMailboxStatus('CONFIGURED', 'VERIFIED')).toBe('CONFIGURED');
  });

  it('equal statuses stay as they are', () => {
    expect(worseMailboxStatus('VERIFIED', 'VERIFIED')).toBe('VERIFIED');
  });
});

describe('mailboxStatusBadgeVariant', () => {
  it('maps each status to a distinct variant, failures being destructive', () => {
    expect(mailboxStatusBadgeVariant('CONNECTION_ERROR')).toBe('destructive');
    expect(mailboxStatusBadgeVariant('VERIFIED')).toBe('default');
    expect(mailboxStatusBadgeVariant('CONFIGURED')).toBe('secondary');
  });
});
