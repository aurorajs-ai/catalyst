import { PdfContentNode, PdfHeaderFooterContext } from '@aurora/modules/pdf';

/** Asset path (relative to `assets/`) the top-level composer must register under this logical name. */
export const BILLER_INVOICE_DOCUMENT_LOGO_ASSET_NAME = 'logo';
export const BILLER_INVOICE_DOCUMENT_LOGO_ASSET_PATH = 'pdf/bipdrive-logo.jpg';

/**
 * Every page's header (PRD 4b.2/4b.3): the corporate logo on the left, the contact line and the
 * `Pág. N / M` position on the right. `M` — `context.pageCount` — is only known once the whole
 * document is laid out, which is exactly why this is a per-page CALLBACK rather than a static node.
 */
export function billerBuildPageHeader(context: PdfHeaderFooterContext): PdfContentNode {
  return {
    margin: [40, 20, 40, 0],
    columns: [
      { image: BILLER_INVOICE_DOCUMENT_LOGO_ASSET_NAME, width: 90 },
      {
        stack: [
          { text: 'www.bipdrive.com | info@bipdrive.com', alignment: 'right', bold: true },
          { text: `Pág. ${context.currentPage} / ${context.pageCount}`, alignment: 'right' },
        ],
      },
    ],
  };
}

/** Every page's footer (PRD 4b.2/4b.3): the issuing company's registered name/address and its registry/tax id. */
export function billerBuildPageFooter(_context: PdfHeaderFooterContext): PdfContentNode {
  return {
    margin: [40, 0, 40, 20],
    stack: [
      {
        // PRD 4b.2: line 1 bold at the document's body size; line 2 bold at a SMALLER size
        // ("negrita, cuerpo menor") — the two lines are deliberately not the same size.
        text: 'Bip&Drive, E.D.E., S.A.   Calle Serrano 45, 2 planta, 28001 - Madrid',
        alignment: 'center',
        fontSize: 8,
        bold: true,
      },
      {
        text: 'Inscrita en el Registro Mercantil de Madrid, Tomo 32.186 – Folio 22 - Sección 8 - Hoja M-579231 - Inscripción: 1   CIF: A-86969607',
        alignment: 'center',
        fontSize: 6,
        bold: true,
      },
    ],
  };
}
