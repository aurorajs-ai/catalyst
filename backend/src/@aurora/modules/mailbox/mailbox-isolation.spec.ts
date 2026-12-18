import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Isolation invariant (HR-BARRELS-004): the port names its providers, but no adapter and no
// library type leaves an adapter submodule. The property is proven over what the port exports,
// over the text of its own source files, and by making the IMAP library throw on load.
const PORT_DIRECTORY = import.meta.dirname;

describe('@aurora/modules/mailbox isolation', () => {
  afterEach(() => {
    vi.doUnmock('imapflow');
    vi.resetModules();
  });

  // Dynamic import, not require(): the `@aurora` path alias only resolves through a real `import()`.
  it('exports exactly the seven runtime symbols of the port barrel and no adapter', async () => {
    const barrel = await import('@aurora/modules/mailbox/index.js');

    expect(Object.keys(barrel).sort()).toEqual([
      'MAILBOX_INBOX_FOLDER',
      'MAILBOX_OUTBOUND_PROVIDER',
      'MAILBOX_PROVIDER',
      'MAILBOX_READER_ERROR_CODE',
      'MailboxCatalogProviders',
      'MailboxReaderError',
      'MailboxReaderService',
    ]);
  });

  it('keeps adapter imports, the IMAP library and Graph types out of every port source file', () => {
    const portSources = readdirSync(PORT_DIRECTORY, { withFileTypes: true }).filter(
      (entry) => entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts'),
    );

    expect(portSources.length).toBeGreaterThan(0);
    for (const source of portSources) {
      const text = readFileSync(join(PORT_DIRECTORY, source.name), 'utf8');

      expect(text, `${source.name} imports an adapter`).not.toMatch(
        /(?:from|import)\s*\(?\s*['"]\.\/(?:microsoft-365|imap|google|outbound)\b/,
      );
      expect(text, `${source.name} imports the IMAP library`).not.toMatch(/['"]imapflow['"]/);
      expect(text, `${source.name} imports the SMTP library`).not.toMatch(/['"]nodemailer/);
      expect(text, `${source.name} imports a bounded context`).not.toMatch(/['"]@app\//);
      expect(text, `${source.name} names a Graph type`).not.toMatch(/graph|odata/i);
    }
  });

  it('exports only the adapter service and its descriptor from the Microsoft 365 sub-barrel', async () => {
    const subBarrel = await import('@aurora/modules/mailbox/microsoft-365/index.js');

    expect(Object.keys(subBarrel).sort()).toEqual([
      'Microsoft365MailboxReaderService',
      'microsoft365InboundDescriptor',
    ]);
  });

  it('exports only the adapter service and its descriptor from the IMAP sub-barrel', async () => {
    const subBarrel = await import('@aurora/modules/mailbox/imap/index.js');

    expect(Object.keys(subBarrel).sort()).toEqual([
      'ImapMailboxReaderService',
      'imapInboundDescriptor',
    ]);
  });

  it('exports only the adapter service and its descriptor from the Google sub-barrel', async () => {
    const subBarrel = await import('@aurora/modules/mailbox/google/index.js');

    expect(Object.keys(subBarrel).sort()).toEqual([
      'GoogleMailboxReaderService',
      'googleInboundDescriptor',
    ]);
  });

  it.each([
    ['smtp', 'smtpOutboundDescriptor'],
    ['microsoft-365', 'createMicrosoft365OutboundDescriptor'],
    ['google', 'googleOutboundDescriptor'],
  ])('exports only the descriptor from the outbound %s sub-barrel', async (folder, descriptor) => {
    const subBarrel = await import(`@aurora/modules/mailbox/outbound/${folder}/index.js`);

    expect(Object.keys(subBarrel)).toEqual([descriptor]);
  });

  it('resolves the port barrel even when the IMAP library throws on load', async () => {
    vi.resetModules();
    vi.doMock('imapflow', () => {
      throw new Error('imapflow must not be reachable through the port barrel');
    });

    await expect(import('@aurora/modules/mailbox/index.js')).resolves.toBeDefined();
  });
});
