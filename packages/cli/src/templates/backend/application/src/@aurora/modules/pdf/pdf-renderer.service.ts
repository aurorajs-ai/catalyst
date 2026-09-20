import { PdfDocumentDefinition } from './pdf-document.types.js';

/**
 * The platform's single PDF rendering port (HR-PORTS-001). An abstract class doubles as the DI
 * token `@config/pdf` binds to one concrete implementation — the same shape `@aurora/modules/mailer`
 * uses for `MailerTransportService`. The port speaks document structure only, never a bounded
 * context's own aggregates: a caller hands it a `PdfDocumentDefinition` and gets a buffer back, with
 * no rendering library appearing anywhere in its own imports or types.
 */
export abstract class PdfRendererService {
  abstract render(document: PdfDocumentDefinition): Promise<Buffer>;
}
