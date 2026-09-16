import { ClassProvider, Provider } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PdfRendererService } from '@aurora/modules/pdf';
import { PdfmakeRendererService } from '@aurora/modules/pdf/pdfmake';

import { pdfRendererProviderBindings } from './pdf-renderer.module';

function findClassBinding(bindings: Provider[], token: unknown): ClassProvider {
  const binding = bindings.find(
    (candidate): candidate is ClassProvider =>
      typeof candidate === 'object' &&
      candidate !== null &&
      (candidate as ClassProvider).provide === token,
  );
  if (!binding) {
    throw new Error('No binding found for the requested token');
  }
  return binding;
}

describe('pdfRendererProviderBindings', () => {
  it('binds PdfRendererService to PdfmakeRendererService by useClass', () => {
    expect(findClassBinding(pdfRendererProviderBindings, PdfRendererService).useClass).toBe(
      PdfmakeRendererService,
    );
  });

  it('constructing the bound class never throws', () => {
    const binding = findClassBinding(pdfRendererProviderBindings, PdfRendererService);
    expect(() => new binding.useClass()).not.toThrow();
  });

  // Requirement "Exactly one implementation is bound per project, and binding it is a code
  // decision" (backend-pdf-rendering spec): the choice is a fixed useClass a reviewer reads in a
  // diff, never a runtime switch. Source-scanned rather than behaviorally tested because "no
  // environment read, no ternary" is a property of the FILE TEXT, not of any runtime value it
  // could produce.
  it('reads no environment variable and branches on nothing to pick the implementation', () => {
    const source = readFileSync(join(__dirname, 'pdf-renderer.module.ts'), 'utf8');

    expect(source).not.toMatch(/process\.env/);
    expect(source).not.toMatch(/\?\s*[A-Za-z]/); // no ternary selecting a class
  });
});
