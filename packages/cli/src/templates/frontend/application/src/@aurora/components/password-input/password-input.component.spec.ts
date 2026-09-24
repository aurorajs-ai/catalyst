/**
 * TDD spec for AuroraPasswordInput.
 *
 * Tests cover:
 *  2.1 Toggle: click ojo → type alterna password/text; aria-label alterna.
 *  2.2 Generate: click generar → formField value cambia, se emite generated.
 *  2.3 showGenerate=false: botón generar no se renderiza; ojo sí.
 *  2.4 Defaults aria-labels en inglés cuando no se proveen labels.
 *  2.5 Accesibilidad: botones type="button", focusables, aria-label; input con id.
 *  1.6 El password generado NUNCA contiene I, O, l, 0, ni 1.
 *
 * Strategy: uses a real Signal Forms `form()` so the `FormField` directive on
 * the native <input> can initialize properly. We read state via
 * `testForm.password().value()` after interactions.
 */

import '@angular/compiler';
import { type ComponentRef, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { AuroraPasswordInput } from './password-input.component';

// ─── Real test form ───────────────────────────────────────────────────────────

/** Create a minimal Signal Forms root form with a `password` string field. */
function makeTestForm() {
  return form(signal({ password: '' }));
}

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('AuroraPasswordInput', () => {
  let fixture: ComponentFixture<AuroraPasswordInput>;
  let component: AuroraPasswordInput;
  let componentRef: ComponentRef<AuroraPasswordInput>;
  let testForm: ReturnType<typeof makeTestForm>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AuroraPasswordInput],
    });

    fixture = TestBed.createComponent(AuroraPasswordInput);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;

    // `form()` uses `inject()` internally — must run inside an injection context.
    testForm = TestBed.runInInjectionContext(() => makeTestForm());
    componentRef.setInput('formField', testForm.password);
    fixture.detectChanges();
  });

  // ─── 2.1 Toggle ────────────────────────────────────────────────────────────

  describe('toggle (eye button)', () => {
    it('should render the input as type="password" initially', () => {
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.type).toBe('password');
    });

    it('should switch to type="text" after clicking the eye button', () => {
      const eyeButton = fixture.nativeElement.querySelector(
        '[data-testid="toggle-visibility"]',
      ) as HTMLButtonElement;
      eyeButton.click();
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.type).toBe('text');
    });

    it('should switch back to type="password" on a second click', () => {
      const eyeButton = fixture.nativeElement.querySelector(
        '[data-testid="toggle-visibility"]',
      ) as HTMLButtonElement;
      eyeButton.click();
      fixture.detectChanges();
      eyeButton.click();
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.type).toBe('password');
    });

    it('should show "Show password" aria-label initially', () => {
      const eyeButton = fixture.nativeElement.querySelector(
        '[data-testid="toggle-visibility"]',
      ) as HTMLButtonElement;
      expect(eyeButton.getAttribute('aria-label')).toBe('Show password');
    });

    it('should switch aria-label to "Hide password" when revealed', () => {
      const eyeButton = fixture.nativeElement.querySelector(
        '[data-testid="toggle-visibility"]',
      ) as HTMLButtonElement;
      eyeButton.click();
      fixture.detectChanges();
      expect(eyeButton.getAttribute('aria-label')).toBe('Hide password');
    });
  });

  // ─── 2.2 Generate ──────────────────────────────────────────────────────────

  describe('generate button', () => {
    it('should write a non-empty value into the formField when clicked', () => {
      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      ) as HTMLButtonElement;
      generateButton.click();
      fixture.detectChanges();
      // Read the written value via the real Signal Forms field state.
      expect(testForm.password().value().length).toBeGreaterThan(0);
    });

    it('should emit generated with the new password value', () => {
      const generatedValues: string[] = [];
      component.generated.subscribe((v: string) => generatedValues.push(v));

      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      ) as HTMLButtonElement;
      generateButton.click();
      fixture.detectChanges();

      expect(generatedValues.length).toBe(1);
      expect(generatedValues[0].length).toBeGreaterThan(0);
    });

    it('should reveal the password after generating (type becomes text)', () => {
      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      ) as HTMLButtonElement;
      generateButton.click();
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.type).toBe('text');
    });

    it('should write the same value that is emitted via generated', () => {
      const generatedValues: string[] = [];
      component.generated.subscribe((v: string) => generatedValues.push(v));

      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      ) as HTMLButtonElement;
      generateButton.click();
      fixture.detectChanges();

      expect(testForm.password().value()).toBe(generatedValues[0]);
    });
  });

  // ─── 1.6 Ambiguous chars exclusion ─────────────────────────────────────────

  describe('ambiguous character exclusion', () => {
    it('should never include I, O, l, 0, or 1 in any generated password', () => {
      const ambiguous = new Set(['I', 'O', 'l', '0', '1']);
      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      ) as HTMLButtonElement;

      // Generate 30 passwords to ensure stochastic coverage.
      for (let i = 0; i < 30; i++) {
        generateButton.click();
        fixture.detectChanges();
        const written = testForm.password().value();
        for (const char of written) {
          expect(ambiguous.has(char)).toBe(false);
        }
      }
    });
  });

  // ─── 2.3 showGenerate=false ────────────────────────────────────────────────

  describe('showGenerate=false', () => {
    beforeEach(() => {
      componentRef.setInput('showGenerate', false);
      fixture.detectChanges();
    });

    it('should NOT render the generate button', () => {
      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      );
      expect(generateButton).toBeNull();
    });

    it('should still render the eye toggle button', () => {
      const eyeButton = fixture.nativeElement.querySelector('[data-testid="toggle-visibility"]');
      expect(eyeButton).not.toBeNull();
    });
  });

  // ─── 2.4 Default labels ────────────────────────────────────────────────────

  describe('default aria-labels (English)', () => {
    it('should use "Show password" as the default show label', () => {
      const eyeButton = fixture.nativeElement.querySelector(
        '[data-testid="toggle-visibility"]',
      ) as HTMLButtonElement;
      expect(eyeButton.getAttribute('aria-label')).toBe('Show password');
    });

    it('should use "Generate password" as the default generate label', () => {
      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      ) as HTMLButtonElement;
      expect(generateButton.getAttribute('aria-label')).toBe('Generate password');
    });
  });

  // ─── 2.5 Accessibility ─────────────────────────────────────────────────────

  describe('accessibility', () => {
    it('should render the eye button with type="button"', () => {
      const eyeButton = fixture.nativeElement.querySelector(
        '[data-testid="toggle-visibility"]',
      ) as HTMLButtonElement;
      expect(eyeButton.type).toBe('button');
    });

    it('should render the generate button with type="button"', () => {
      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      ) as HTMLButtonElement;
      expect(generateButton.type).toBe('button');
    });

    it('should bind the inputId to the underlying <input id>', () => {
      componentRef.setInput('inputId', 'my-password');
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.id).toBe('my-password');
    });

    it('should have aria-label on the eye button', () => {
      const eyeButton = fixture.nativeElement.querySelector(
        '[data-testid="toggle-visibility"]',
      ) as HTMLButtonElement;
      expect(eyeButton.hasAttribute('aria-label')).toBe(true);
    });

    it('should have aria-label on the generate button', () => {
      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      ) as HTMLButtonElement;
      expect(generateButton.hasAttribute('aria-label')).toBe(true);
    });

    it('should forward ariaRequired to the underlying <input aria-required>', () => {
      componentRef.setInput('ariaRequired', true);
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.getAttribute('aria-required')).toBe('true');
    });

    it('should leave aria-required absent when not bound — a bound false is a real contract, not the same as unbound', () => {
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.getAttribute('aria-required')).toBeNull();
    });
  });

  // ─── Custom labels override ─────────────────────────────────────────────────

  describe('custom labels', () => {
    it('should use the custom showPasswordLabel when provided', () => {
      componentRef.setInput('showPasswordLabel', 'Mostrar contraseña');
      fixture.detectChanges();
      const eyeButton = fixture.nativeElement.querySelector(
        '[data-testid="toggle-visibility"]',
      ) as HTMLButtonElement;
      expect(eyeButton.getAttribute('aria-label')).toBe('Mostrar contraseña');
    });

    it('should use the custom generatePasswordLabel when provided', () => {
      componentRef.setInput('generatePasswordLabel', 'Generar contraseña');
      fixture.detectChanges();
      const generateButton = fixture.nativeElement.querySelector(
        '[data-testid="generate-password"]',
      ) as HTMLButtonElement;
      expect(generateButton.getAttribute('aria-label')).toBe('Generar contraseña');
    });
  });
});
