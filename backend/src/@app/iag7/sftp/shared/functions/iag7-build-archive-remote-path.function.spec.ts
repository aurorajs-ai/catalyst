import {
  iag7BuildArchiveFilename,
  iag7BuildArchiveRemotePath,
  type Iag7ArchiveRemotePathInput,
} from './iag7-build-archive-remote-path.function.js';

const input = (
  overrides: Partial<Iag7ArchiveRemotePathInput> = {},
): Iag7ArchiveRemotePathInput => ({
  basePath: '/archive',
  invoiceDate: '2026-10-15',
  supplierExternalId: 'S-100',
  legalEntityExternalId: '1000',
  paymentMethodCode: 'TRANSFER',
  filename: 'F-1_inv-1.pdf',
  ...overrides,
});

describe('iag7BuildArchiveRemotePath', () => {
  describe('the layout is base / year / month / supplier / legal entity [/ payment method] / file', () => {
    it('includes the payment method level when the invoice has a payment method', () => {
      expect(iag7BuildArchiveRemotePath(input())).toBe(
        '/archive/2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
      );
    });

    it.each([null, '', '   '])(
      'leaves the payment method level out when the code is %j',
      (paymentMethodCode) => {
        expect(iag7BuildArchiveRemotePath(input({ paymentMethodCode }))).toBe(
          '/archive/2026/10/S-100/1000/F-1_inv-1.pdf',
        );
      },
    );

    it('takes year and month from the invoice date as written, without a Date conversion', () => {
      expect(iag7BuildArchiveRemotePath(input({ invoiceDate: '2026-01-01' }))).toContain(
        '/2026/01/',
      );
      expect(iag7BuildArchiveRemotePath(input({ invoiceDate: '2025-12-31' }))).toContain(
        '/2025/12/',
      );
    });

    it('rejects an invoice date that is not YYYY-MM-DD', () => {
      expect(() => iag7BuildArchiveRemotePath(input({ invoiceDate: '15/10/2026' }))).toThrow(
        /invoice date/i,
      );
    });
  });

  describe('the base path', () => {
    it('stays absolute when it starts with a slash and relative when it does not', () => {
      expect(iag7BuildArchiveRemotePath(input({ basePath: '/data/archive/' }))).toMatch(
        /^\/data\/archive\/2026\//,
      );
      expect(iag7BuildArchiveRemotePath(input({ basePath: 'archive' }))).toMatch(
        /^archive\/2026\//,
      );
    });

    it('starts at the year, relative to the home of the user, when no base path is configured', () => {
      expect(iag7BuildArchiveRemotePath(input({ basePath: '' }))).toBe(
        '2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
      );
      expect(iag7BuildArchiveRemotePath(input({ basePath: '  ' }))).toBe(
        '2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
      );
    });

    it('collapses repeated slashes and never lets a parent segment climb out of the base', () => {
      const path = iag7BuildArchiveRemotePath(input({ basePath: '/data//archive/../../etc' }));

      expect(path.split('/')).not.toContain('..');
      expect(path.startsWith('/data/archive/')).toBe(true);
    });
  });

  describe('sanitization: a value from the data can never add, remove or climb a level', () => {
    const levelsOf = (path: string) => path.split('/').filter(Boolean).length;
    const baseLevels = 1;
    // base + year + month + supplier + legal entity + payment method + file
    const expectedLevels = baseLevels + 6;

    it.each([
      ['a parent segment', '..'],
      ['a current segment', '.'],
      ['a traversal with slashes', '../../etc/passwd'],
      ['a traversal with backslashes', '..\\..\\windows'],
      ['an absolute path', '/etc/passwd'],
      ['a drive path', 'C:\\Windows'],
      ['control characters', 'S-1\u0000\u0007\n\r\t'],
      ['only spaces', '   '],
      ['an empty string', ''],
    ])('keeps the supplier as exactly one level for %s', (_name, supplierExternalId) => {
      const path = iag7BuildArchiveRemotePath(input({ supplierExternalId }));

      expect(levelsOf(path)).toBe(expectedLevels);
      expect(path.split('/')).not.toContain('..');
      expect(path.split('/')).not.toContain('.');
      expect(path).not.toContain('\\');
      // eslint-disable-next-line no-control-regex
      expect(path).not.toMatch(/[\u0000-\u001f\u007f]/);
    });

    it.each([
      ['legal entity', { legalEntityExternalId: '../../x' }],
      ['payment method', { paymentMethodCode: '../../x' }],
      ['file name', { filename: '../../x.pdf' }],
    ])('keeps the %s as exactly one level for a traversal value', (_name, overrides) => {
      const path = iag7BuildArchiveRemotePath(input(overrides));

      expect(levelsOf(path)).toBe(expectedLevels);
      expect(path.split('/')).not.toContain('..');
      expect(path).not.toContain('..');
    });

    it('trims each segment and keeps the readable part of the value', () => {
      expect(iag7BuildArchiveRemotePath(input({ supplierExternalId: '  S-100  ' }))).toContain(
        '/2026/10/S-100/1000/',
      );
    });

    it('replaces a separator inside a value instead of dropping the value', () => {
      expect(iag7BuildArchiveRemotePath(input({ supplierExternalId: 'A/B' }))).toContain('/A_B/');
    });
  });
});

describe('iag7BuildArchiveFilename', () => {
  it('is the supplier invoice number, the invoice id and the extension', () => {
    expect(
      iag7BuildArchiveFilename({
        supplierInvoiceNumber: 'F-2026/001',
        invoiceId: 'inv-1',
        extension: 'pdf',
      }),
    ).toBe('F-2026_001_inv-1.pdf');
  });

  it('is only the invoice id and the extension when the supplier invoice number is missing', () => {
    expect(
      iag7BuildArchiveFilename({
        supplierInvoiceNumber: null,
        invoiceId: 'inv-1',
        extension: 'pdf',
      }),
    ).toBe('inv-1.pdf');
    expect(
      iag7BuildArchiveFilename({
        supplierInvoiceNumber: '  ',
        invoiceId: 'inv-1',
        extension: 'pdf',
      }),
    ).toBe('inv-1.pdf');
  });

  it('makes the invoice id part of every name, so two invoices with the same number do not overwrite each other', () => {
    const first = iag7BuildArchiveFilename({
      supplierInvoiceNumber: 'F-1',
      invoiceId: 'inv-1',
      extension: 'pdf',
    });
    const second = iag7BuildArchiveFilename({
      supplierInvoiceNumber: 'F-1',
      invoiceId: 'inv-2',
      extension: 'pdf',
    });

    expect(first).not.toBe(second);
  });

  it('keeps the extension a plain suffix: no dot, no separator, no traversal', () => {
    expect(
      iag7BuildArchiveFilename({
        supplierInvoiceNumber: 'F-1',
        invoiceId: 'inv-1',
        extension: '.PDF',
      }),
    ).toBe('F-1_inv-1.PDF');
    expect(
      iag7BuildArchiveFilename({
        supplierInvoiceNumber: 'F-1',
        invoiceId: 'inv-1',
        extension: '../../sh',
      }),
    ).toBe('F-1_inv-1.sh');
    expect(
      iag7BuildArchiveFilename({ supplierInvoiceNumber: 'F-1', invoiceId: 'inv-1', extension: '' }),
    ).toBe('F-1_inv-1.bin');
  });

  it('cannot add a level through the supplier invoice number', () => {
    const name = iag7BuildArchiveFilename({
      supplierInvoiceNumber: '../../etc/passwd',
      invoiceId: 'inv-1',
      extension: 'pdf',
    });

    expect(name).not.toContain('/');
    expect(name).not.toContain('\\');
    expect(name).not.toContain('..');
  });
});
