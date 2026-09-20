import { PdfRendererService } from '@aurora/modules/pdf/index.js';
import { PdfmakeRendererService } from '@aurora/modules/pdf/pdfmake/index.js';
import { Module, Provider } from '@nestjs/common';

// Composition point (D2): the ONLY file that wires the abstract PdfRendererService port to a
// concrete implementation. Provider selection is a PROJECT decision made HERE, in code, not by an
// env var — this repo wires pdfmake (D1). A consuming bounded context keeps NO concrete-renderer
// knowledge; it only imports `PdfRendererModule` below. No module consumes it today.
export const pdfRendererProviderBindings: Provider[] = [
  { provide: PdfRendererService, useClass: PdfmakeRendererService },
];

@Module({
  providers: [...pdfRendererProviderBindings],
  exports: [PdfRendererService],
})
export class PdfRendererModule {}
