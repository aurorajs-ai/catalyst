// PUBLIC SUB-BARREL: the adapter, and only the adapter (HR-BARRELS-004). Importable ONLY from
// `@config/pdf` (the composition point) and this adapter's own spec — never from `@app/<bc>/**` or
// from the top-level `@aurora/modules/pdf` barrel, which would defeat the isolation this sub-barrel
// exists to enforce.
export { PdfmakeRendererService } from './pdfmake-renderer.service.js';
