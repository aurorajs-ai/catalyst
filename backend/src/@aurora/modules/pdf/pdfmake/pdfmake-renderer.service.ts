import { Injectable } from '@nestjs/common';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
// eslint-disable-next-line @typescript-eslint/no-require-imports -- pdfmake ships no ESM default
// export ts-jest resolves cleanly; `import pdfMake from 'pdfmake'` and `require` load the SAME
// CJS singleton (`js/index.js` exports `new pdfmake()`), so this is not a lazy-load trick — it is
// the isolation boundary itself: this is the ONLY file below `@aurora/modules/pdf` allowed to
// reach the library (design D2, HR-BARRELS-004).
const pdfMake = require('pdfmake');

import {
  PdfContentNode,
  PdfDocumentDefinition,
  PdfHeaderFooterBuilder,
} from '../pdf-document.types.js';
import { PdfRendererService } from '../pdf-renderer.service.js';

// pdfmake's Node build renders through PDFKit, whose 14 "standard" font names (Helvetica among
// them) need no font FILE at all — no TTF to ship, no licensing question. Design D11: this stands
// in for the PRD's unlicensed Century Gothic/Avenir until a licensed font file is supplied.
const FONT_FAMILY = 'Helvetica';
const ALLOWED_LOCAL_FONT_NAMES = new Set([
  'Helvetica',
  'Helvetica-Bold',
  'Helvetica-Oblique',
  'Helvetica-BoldOblique',
]);
const FONTS = {
  [FONT_FAMILY]: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique',
  },
};

const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

// Mirrors `MailerCLientModule`'s `join(__dirname, '..', '..', '..')` + `assets/...` (design D2):
// resolves identically from `src/` under ts-node/ts-jest and from `dist/src/` after a build,
// because `nest-cli.json`'s `assets/**/*` copy mirrors the `src/` tree one-to-one into `dist/src/`.
// This adapter sits one folder deeper than the mailer module (`pdf/pdfmake/`, not `mailer/`), hence
// the extra `..`.
const ASSETS_ROOT = join(__dirname, '..', '..', '..', '..', 'assets');

/**
 * The `pdfmake`-backed implementation of `PdfRendererService` (design D1). It lives BESIDE the
 * port, in `@aurora/modules/pdf/`, but deliberately OUTSIDE the port's own `index.ts` barrel —
 * reachable only through this folder's own `pdfmake/index.ts` sub-barrel.
 *
 * This diverges from `@aurora/modules/mailer`, whose `index.ts` re-exports its concrete transport
 * (`MailerSMTPTransportService`) directly. That is fine for mailer: `MAILER_ENABLED` gates the SDK
 * behind a runtime flag, so a stray re-export costs nothing extra. It is NOT fine here: `pdfmake`
 * has no such gate, `@aurora/modules/index.ts` re-exports the PDF barrel unconditionally, and
 * `app.module.ts` imports from it — so a barrel that re-exported this class would drag `pdfmake`
 * into the boot graph of every consumer of `@aurora/modules`, not just the one that renders a PDF.
 * `pdf-isolation.spec.ts` guards this property by making `pdfmake` throw on `require` and asserting
 * the port's barrel still imports clean; DO NOT "fix" the split back to the mailer's shape — it
 * would silently reintroduce the dependency this test exists to catch.
 */
@Injectable()
export class PdfmakeRendererService extends PdfRendererService {
  async render(document: PdfDocumentDefinition): Promise<Buffer> {
    pdfMake.setUrlAccessPolicy(() => false);
    pdfMake.setLocalAccessPolicy((path: string) => ALLOWED_LOCAL_FONT_NAMES.has(path));
    pdfMake.setFonts(FONTS);

    const pdfDocGenerator = pdfMake.createPdf({
      content: document.content,
      images: this.resolveImages(document.images),
      defaultStyle: { font: FONT_FAMILY, ...(document.defaultStyle ?? {}) },
      styles: document.styles,
      header: document.header ? this.toDynamicContent(document.header) : undefined,
      footer: document.footer ? this.toDynamicContent(document.footer) : undefined,
      pageMargins: document.pageMargins,
    });

    return pdfDocGenerator.getBuffer();
  }

  // Requirement "Document assets ship with the build" / "A missing asset fails loudly"
  // (backend-pdf-rendering spec): resolved at RENDER time, relative to the running code, and
  // embedded as a base64 data URI — never a bare file path — so pdfmake's own file-path branch
  // (and the local-access-policy check that guards it) is never exercised for images at all.
  private resolveImages(images?: Record<string, string>): Record<string, string> | undefined {
    if (!images) return undefined;

    const resolved: Record<string, string> = {};
    for (const [name, relativePath] of Object.entries(images)) {
      const absolutePath = join(ASSETS_ROOT, relativePath);
      if (!existsSync(absolutePath)) {
        throw new Error(
          `PdfmakeRendererService: missing document asset '${relativePath}' (referenced as '${name}')`,
        );
      }
      const contentType =
        CONTENT_TYPE_BY_EXTENSION[extname(absolutePath).toLowerCase()] ??
        'application/octet-stream';
      resolved[name] =
        `data:${contentType};base64,${readFileSync(absolutePath).toString('base64')}`;
    }
    return resolved;
  }

  // Adapts the port's context-object callback to pdfmake's positional `(currentPage, pageCount,
  // pageSize) => Content` signature — the ONE place that convention leaks into this file, kept out
  // of the port and out of every caller of it.
  private toDynamicContent(
    builder: PdfHeaderFooterBuilder,
  ): (currentPage: number, pageCount: number) => PdfContentNode {
    return (currentPage: number, pageCount: number) => builder({ currentPage, pageCount });
  }
}
