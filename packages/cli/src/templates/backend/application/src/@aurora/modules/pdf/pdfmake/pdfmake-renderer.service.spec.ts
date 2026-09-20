import { PdfmakeRendererService } from './pdfmake-renderer.service.js';

describe('PdfmakeRendererService', () => {
  let service: PdfmakeRendererService;

  beforeEach(() => {
    service = new PdfmakeRendererService();
  });

  // The one assertion in this whole change made against a BINARY rather than a value (design D10):
  // everything else asserts the document definition pdfmake receives, never pdfmake's own output.
  it('renders a minimal document definition to a non-empty PDF buffer', async () => {
    const buffer = await service.render({
      content: [{ text: 'Hello world' }],
    });

    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
    expect(buffer.subarray(0, 4).toString()).toBe('%PDF');
  });

  it('embeds a referenced asset that exists under assets/pdf', async () => {
    const buffer = await service.render({
      content: [{ image: 'logo', width: 50 }],
      images: { logo: 'pdf/bipdrive-logo.jpg' },
    });

    expect(buffer.subarray(0, 4).toString()).toBe('%PDF');
  });

  // Requirement "A missing asset fails loudly" (backend-pdf-rendering spec): the render must
  // reject with an error naming the missing asset, never produce a document with a blank space.
  it('fails loudly, naming the asset, when a referenced asset is absent from the artifact', async () => {
    await expect(
      service.render({
        content: [{ image: 'missing', width: 50 }],
        images: { missing: 'pdf/does-not-exist.jpg' },
      }),
    ).rejects.toThrow(/pdf\/does-not-exist\.jpg/);
  });

  it("renders header and footer callbacks fed by the engine's currentPage/pageCount", async () => {
    const seenContexts: Array<{ currentPage: number; pageCount: number }> = [];

    const buffer = await service.render({
      content: [{ text: 'Body' }],
      header: (context) => {
        seenContexts.push(context);
        return { text: `Pag. ${context.currentPage} / ${context.pageCount}` };
      },
      footer: (context) => ({ text: `Footer ${context.currentPage}` }),
    });

    expect(buffer.subarray(0, 4).toString()).toBe('%PDF');
    expect(seenContexts.length).toBeGreaterThan(0);
    expect(seenContexts[0]).toEqual({ currentPage: 1, pageCount: 1 });
  });
});
