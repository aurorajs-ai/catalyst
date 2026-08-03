import { environment } from 'environments/environment';
import { resolveStorageFileUrl } from './resolve-storage-file-url';

const API_ORIGIN = new URL(environment.api.rest).origin;

describe('resolveStorageFileUrl', () => {
  it('prepends the API origin to a root-relative private reference', () => {
    expect(resolveStorageFileUrl('/api/storage-account/file-manager/private/bp-1/doc.pdf')).toBe(
      `${API_ORIGIN}/api/storage-account/file-manager/private/bp-1/doc.pdf`,
    );
  });

  it('preserves the signature query params when prepending', () => {
    expect(
      resolveStorageFileUrl('/api/storage-account/file-manager/private/bp-1/doc.pdf?exp=1&sig=abc'),
    ).toBe(`${API_ORIGIN}/api/storage-account/file-manager/private/bp-1/doc.pdf?exp=1&sig=abc`);
  });

  it('does not double the /api segment', () => {
    // The persisted url already starts with `/api`, and `environment.api.rest`
    // ends with `/api` — prepending the whole base instead of just the origin
    // would produce `/api/api/...`.
    const resolved = resolveStorageFileUrl('/api/storage-account/file-manager/private/x.pdf');

    expect(resolved).not.toContain('/api/api/');
  });

  it('passes an absolute url through untouched (e.g. an Azure blob with its SAS)', () => {
    const azure = 'https://acct.blob.core.windows.net/private/doc.pdf?sv=2024&sig=xyz';

    expect(resolveStorageFileUrl(azure)).toBe(azure);
  });

  it('returns null when there is no url', () => {
    expect(resolveStorageFileUrl(null)).toBeNull();
    expect(resolveStorageFileUrl(undefined)).toBeNull();
    expect(resolveStorageFileUrl('')).toBeNull();
  });
});
