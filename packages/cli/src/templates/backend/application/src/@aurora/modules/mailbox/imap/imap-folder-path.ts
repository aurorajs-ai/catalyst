import { MAILBOX_INBOX_FOLDER } from '../mailbox-reader.types.js';

// Projection of an IMAP LIST entry: plain values, so no library type leaves the service.
export interface ImapFolderListEntry {
  path: string;
  // `null` on a flat namespace.
  delimiter: string | null;
}

const SERVER_INBOX = 'INBOX';

/**
 * Maps a port folder path (`/`-separated display names) onto the server's own path, or `null`
 * when no listed folder matches. Exactly one candidate is built and nothing else is tried: no
 * namespace prefix, no case folding beyond the first `Inbox` segment.
 */
export function resolveImapFolderPath(
  portPath: string,
  listEntries: ImapFolderListEntry[],
): string | null {
  const segments = portPath.split('/');
  if (segments.some((segment) => segment.length === 0)) {
    return null;
  }
  if (segments[0].toLowerCase() === MAILBOX_INBOX_FOLDER.toLowerCase()) {
    segments[0] = SERVER_INBOX;
  }

  const delimiter = listEntries.find((entry) => entry.path === SERVER_INBOX)?.delimiter ?? null;
  if (delimiter === null && segments.length > 1) {
    return null;
  }
  if (delimiter !== null && segments.some((segment) => segment.includes(delimiter))) {
    return null;
  }

  const candidate = segments.join(delimiter ?? '');
  return listEntries.some((entry) => entry.path === candidate) ? candidate : null;
}
