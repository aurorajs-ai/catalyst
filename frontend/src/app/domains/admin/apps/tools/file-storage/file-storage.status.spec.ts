/**
 * TDD spec for the file storage status helper: the form badge must tell a failing storage
 * (destructive) from an untested one (secondary) and a proven one (default).
 */
import { fileStorageStatusBadgeVariant } from './file-storage.status';

describe('fileStorageStatusBadgeVariant', () => {
  it('maps each status to a distinct variant, failures being destructive', () => {
    expect(fileStorageStatusBadgeVariant('CONNECTION_ERROR')).toBe('destructive');
    expect(fileStorageStatusBadgeVariant('VERIFIED')).toBe('default');
    expect(fileStorageStatusBadgeVariant('CONFIGURED')).toBe('secondary');
  });

  it('falls back to the untested look for a status it does not know', () => {
    expect(fileStorageStatusBadgeVariant(null)).toBe('secondary');
    expect(fileStorageStatusBadgeVariant('SOMETHING_NEW')).toBe('secondary');
  });
});
