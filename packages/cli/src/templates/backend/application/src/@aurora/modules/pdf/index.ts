// PUBLIC surface of the PDF rendering port. Deliberately does NOT re-export the `pdfmake/`
// sub-barrel — doing so would drag the `pdfmake` library into every consumer of `@aurora/modules`,
// since `@aurora/modules/index.ts` re-exports this barrel and `app.module.ts` imports from it
// (design D2). The adapter is reachable only via the explicit `@aurora/modules/pdf/pdfmake`
// sub-import, from `@config/pdf` and its own spec.
export * from './pdf-document.types.js';
export * from './pdf-renderer.service.js';
