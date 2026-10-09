import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Isolation invariant (design D9, HR-BARRELS-004): no provider type leaves the adapter submodule.
// Unlike the PDF guard there is no library to mock, so the property is proven over what the port
// exports and over the text of its own source files.
const PORT_DIRECTORY = import.meta.dirname;

describe('@aurora/modules/mailbox isolation', () => {
  // Dynamic import, not require(): the `@aurora` path alias only resolves through a real `import()`.
  it('exports exactly the five public symbols of the port barrel', async () => {
    const barrel = await import('@aurora/modules/mailbox/index.js');

    expect(Object.keys(barrel).sort()).toEqual([
      'MAILBOX_INBOX_FOLDER',
      'MAILBOX_PROVIDER',
      'MAILBOX_READER_ERROR_CODE',
      'MailboxReaderError',
      'MailboxReaderService',
    ]);
  });

  it('keeps provider names and the adapter import out of every port source file', () => {
    const portSources = readdirSync(PORT_DIRECTORY, { withFileTypes: true }).filter(
      (entry) => entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts'),
    );

    expect(portSources.length).toBeGreaterThan(0);
    for (const source of portSources) {
      const text = readFileSync(join(PORT_DIRECTORY, source.name), 'utf8');

      expect(text, `${source.name} imports the adapter`).not.toMatch(/\.\/microsoft-365/);
      expect(text, `${source.name} names a provider`).not.toMatch(/graph|odata/i);
    }
  });

  it('exports only the adapter service from the adapter sub-barrel', async () => {
    const subBarrel = await import('@aurora/modules/mailbox/microsoft-365/index.js');

    expect(Object.keys(subBarrel)).toEqual(['Microsoft365MailboxReaderService']);
  });
});
