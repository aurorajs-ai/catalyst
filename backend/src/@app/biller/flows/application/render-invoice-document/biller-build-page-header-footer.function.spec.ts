import {
  billerBuildPageFooter,
  billerBuildPageHeader,
} from './biller-build-page-header-footer.function';

describe('billerBuildPageHeader / billerBuildPageFooter', () => {
  it('numbers a one-page document as "Pág. 1 / 1"', () => {
    const header = billerBuildPageHeader({ currentPage: 1, pageCount: 1 });

    expect(JSON.stringify(header)).toContain('Pág. 1 / 1');
  });

  it('numbers both pages of a two-page document', () => {
    const firstPage = billerBuildPageHeader({ currentPage: 1, pageCount: 2 });
    const secondPage = billerBuildPageHeader({ currentPage: 2, pageCount: 2 });

    expect(JSON.stringify(firstPage)).toContain('Pág. 1 / 2');
    expect(JSON.stringify(secondPage)).toContain('Pág. 2 / 2');
  });

  it('carries the logo image reference on every page', () => {
    const header = billerBuildPageHeader({ currentPage: 1, pageCount: 1 });

    expect(JSON.stringify(header)).toContain('"image":"logo"');
  });

  it('carries the two legal footer lines on every page', () => {
    const footer = billerBuildPageFooter({ currentPage: 1, pageCount: 1 });
    const text = JSON.stringify(footer);

    expect(text).toContain('Bip&Drive, E.D.E., S.A.');
    expect(text).toContain('A-86969607');
  });
});
