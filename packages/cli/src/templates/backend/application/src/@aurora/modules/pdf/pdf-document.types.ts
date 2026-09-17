/**
 * Engine-neutral document definition the PDF rendering port accepts. `PdfContentNode` stays a loose
 * structural bag rather than a typed mirror of a specific engine's content AST — reinventing that
 * AST here would build the general document-rendering framework this change's Non-Goals reject for
 * a single consumer. The adapter is the only place that knows how a node maps onto its engine.
 */
export type PdfContentNode = Record<string, unknown>;

/** What a header/footer builder knows about its position in the document — nothing else. */
export interface PdfHeaderFooterContext {
  currentPage: number;
  pageCount: number;
}

export type PdfHeaderFooterBuilder = (context: PdfHeaderFooterContext) => PdfContentNode;

/** `[left, top, right, bottom]`, in points. */
export type PdfPageMargins = [number, number, number, number];

/**
 * `images` maps a logical name a content node references (e.g. `{ image: 'logo' }`) to an asset
 * path RELATIVE to the backend's `assets/` folder (e.g. `pdf/bipdrive-logo.jpg`) — never a data URI
 * and never an absolute path. Resolving that path to bytes at render time, and failing loudly when
 * it is missing, is the adapter's job (backend-pdf-rendering spec, "Document assets ship with the
 * build").
 */
export interface PdfDocumentDefinition {
  content: PdfContentNode[];
  header?: PdfHeaderFooterBuilder;
  footer?: PdfHeaderFooterBuilder;
  images?: Record<string, string>;
  defaultStyle?: Record<string, unknown>;
  /**
   * Named style dictionary a content node references via `{ style: '<name>' }` instead of repeating
   * its properties inline. Forwarded as-is to the engine (mirrors `defaultStyle`'s pass-through
   * shape) — the port stays engine-neutral because a style is just another property bag, the same
   * contract `PdfContentNode` already has.
   */
  styles?: Record<string, unknown>;
  /**
   * A `header`/`footer` builder renders inside an UNBREAKABLE block confined to exactly
   * `pageMargins.top`/`.bottom` (pdfmake's `LayoutBuilder.addHeadersAndFooters`) — content taller
   * than that margin is not reflowed, it overlaps the body. The engine's own default is a flat
   * `40` on every side, which is too small for a caller whose header carries a logo. Omitting this
   * leaves the caller with no way to reserve the room its own header/footer needs.
   */
  pageMargins?: PdfPageMargins;
}
