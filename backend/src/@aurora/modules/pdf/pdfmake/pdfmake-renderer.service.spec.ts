import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { PdfmakeRendererService } from './pdfmake-renderer.service.js';

// Same expression the renderer resolves document assets against (it sits in this folder).
const ASSETS_ROOT = join(import.meta.dirname, '..', '..', '..', '..', 'assets');

// 1x1 transparent PNG: the smallest valid image pdfmake can embed.
const PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

describe('PdfmakeRendererService', () => {
  let service: PdfmakeRendererService;
  let fixtureDir: string;

  beforeEach(() => {
    service = new PdfmakeRendererService();
    fixtureDir = mkdtempSync(join(tmpdir(), 'pdfmake-asset-test-'));
  });

  afterEach(() => {
    rmSync(fixtureDir, { recursive: true, force: true });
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

  it('embeds a referenced asset that exists under the assets root', async () => {
    // The asset is created by the test, outside the tree, and addressed relative to the assets
    // root, so the spec needs no asset shipped with the backend.
    const imagePath = join(fixtureDir, 'pixel.png');
    writeFileSync(imagePath, PIXEL_PNG);

    const buffer = await service.render({
      content: [{ image: 'logo', width: 50 }],
      images: { logo: relative(ASSETS_ROOT, imagePath) },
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
