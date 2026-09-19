import { ClassProvider, Provider } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PdfRendererService } from '@aurora/modules/pdf/index.js';
import { PdfmakeRendererService } from '@aurora/modules/pdf/pdfmake/index.js';

import { pdfRendererProviderBindings } from './pdf-renderer.module.js';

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

  it('the bound class actually satisfies the PdfRendererService port', () => {
    // `new binding.useClass()` never throwing proves nothing on its own — ANY zero-arg class would
    // pass that. What matters is that the bound class extends the abstract port (so DI callers
    // typed against `PdfRendererService` really get a working `render()`), which a class that
    // merely shares the name would fail.
    const binding = findClassBinding(pdfRendererProviderBindings, PdfRendererService);
    const instance = new binding.useClass();

    expect(instance).toBeInstanceOf(PdfRendererService);
    expect(typeof instance.render).toBe('function');
  });

  // Requirement "Exactly one implementation is bound per project, and binding it is a code
  // decision" (backend-pdf-rendering spec): the choice is a fixed useClass a reviewer reads in a
  // diff, never a runtime switch. Source-scanned rather than behaviorally tested because "no
  // environment read, no ternary" is a property of the FILE TEXT, not of any runtime value it
  // could produce.
  it('reads no environment variable and branches on nothing to pick the implementation', () => {
    const source = readFileSync(join(import.meta.dirname, 'pdf-renderer.module.ts'), 'utf8');

    expect(source).not.toMatch(/process\.env/);
    expect(source).not.toMatch(/\?\s*[A-Za-z]/); // no ternary selecting a class
  });
});
