import { resolveImapFolderPath } from './imap-folder-path.js';

const DOT_SERVER = [
  { path: 'INBOX', delimiter: '.' },
  { path: 'INBOX.Processed', delimiter: '.' },
  { path: 'INBOX.Processed.2026', delimiter: '.' },
  { path: 'Archive', delimiter: '.' },
];

const SLASH_SERVER = [
  { path: 'INBOX', delimiter: '/' },
  { path: 'INBOX/Processed', delimiter: '/' },
  { path: 'Archive', delimiter: '/' },
];

describe('resolveImapFolderPath', () => {
  it.each(['Inbox', 'inbox', 'INBOX', 'iNbOx'])('maps the first segment %j to INBOX', (path) => {
    expect(resolveImapFolderPath(path, DOT_SERVER)).toBe('INBOX');
  });

  it('joins the segments with a dot delimiter', () => {
    expect(resolveImapFolderPath('Inbox/Processed', DOT_SERVER)).toBe('INBOX.Processed');
    expect(resolveImapFolderPath('Inbox/Processed/2026', DOT_SERVER)).toBe('INBOX.Processed.2026');
  });

  it('joins the segments with a slash delimiter', () => {
    expect(resolveImapFolderPath('Inbox/Processed', SLASH_SERVER)).toBe('INBOX/Processed');
  });

  it('resolves a top-level folder only when it is listed under that name', () => {
    expect(resolveImapFolderPath('Archive', DOT_SERVER)).toBe('Archive');
    // No namespace prefix is tried: `INBOX.Archive` is not listed, and `Processed` is not top level.
    expect(resolveImapFolderPath('Processed', DOT_SERVER)).toBeNull();
  });

  it('keeps the case of every segment after the first', () => {
    expect(resolveImapFolderPath('Inbox/processed', DOT_SERVER)).toBeNull();
  });

  it('only rewrites the first segment', () => {
    expect(resolveImapFolderPath('Archive/inbox', DOT_SERVER)).toBeNull();
  });

  it('returns null for a folder that is not listed', () => {
    expect(resolveImapFolderPath('Inbox/Missing', DOT_SERVER)).toBeNull();
    expect(resolveImapFolderPath('Missing', DOT_SERVER)).toBeNull();
  });

  it('returns null for a segment that contains the server delimiter, even if that path is listed', () => {
    // `Inbox/Processed.2026` would address `INBOX.Processed.2026`, a different folder.
    expect(resolveImapFolderPath('Inbox/Processed.2026', DOT_SERVER)).toBeNull();
  });

  it.each(['', '/', 'Inbox/', '/Inbox', 'Inbox//Processed'])(
    'returns null for the path %j with an empty segment',
    (path) => {
      expect(resolveImapFolderPath(path, DOT_SERVER)).toBeNull();
    },
  );

  it('resolves only a single segment on a flat namespace', () => {
    const flatServer = [
      { path: 'INBOX', delimiter: null },
      { path: 'Archive', delimiter: null },
      { path: 'INBOX/Processed', delimiter: null },
    ];

    expect(resolveImapFolderPath('Inbox', flatServer)).toBe('INBOX');
    expect(resolveImapFolderPath('Archive', flatServer)).toBe('Archive');
    expect(resolveImapFolderPath('Inbox/Processed', flatServer)).toBeNull();
  });

  it('returns null for a nested path when the server lists no INBOX to read the delimiter from', () => {
    expect(resolveImapFolderPath('Archive/2026', [{ path: 'Archive', delimiter: '.' }])).toBeNull();
  });
});
