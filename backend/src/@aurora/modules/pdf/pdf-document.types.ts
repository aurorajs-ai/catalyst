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
}
