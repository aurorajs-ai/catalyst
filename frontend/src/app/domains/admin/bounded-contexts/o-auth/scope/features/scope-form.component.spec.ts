import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type OAuthScope } from '@src/src/app/aurora.types';
import { ScopeFormComponent } from './scope-form.component';

/**
 * Pilot for the Angular 22 Signal Forms migration. These tests prove the
 * compat bridge works at runtime: `@angular/forms/signals` validation rules
 * (`required`, `maxLength`) drive the validity and error `kind` of the
 * `SignalFormControl`s held inside a classic `FormGroup`. The component
 * template is intentionally NOT rendered (no `detectChanges`) so the lazy
 * transloco scope loader is never invoked — only the form model is exercised.
 */
describe('ScopeFormComponent (Signal Forms pilot)', () => {
  let fixture: ComponentFixture<ScopeFormComponent>;
  let component: ScopeFormComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ScopeFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(ScopeFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'new');
  });

  it('starts invalid: required code and name are empty', () => {
    expect(component.signalForm.get('code')?.errors).toEqual({ required: expect.anything() });
    expect(component.signalForm.get('name')?.errors).toEqual({ required: expect.anything() });
    expect(component.signalForm.invalid).toBe(true);
  });

  it('becomes valid once required fields hold values within their length limits', () => {
    component.signalForm.get('code')?.setValue('read');
    component.signalForm.get('name')?.setValue('Read access');
    expect(component.signalForm.valid).toBe(true);
    expect(component.signalForm.get('code')?.errors).toBeNull();
  });

  it('flags a maxLength violation with the Signal Forms "maxLength" kind', () => {
    component.signalForm.get('code')?.setValue('x'.repeat(65));
    const errors = component.signalForm.get('code')?.errors;
    expect(errors).not.toBeNull();
    expect(Object.keys(errors ?? {})).toContain('maxLength');
  });

  it('submit() does not emit save while the form is invalid', () => {
    const saved: OAuthScope[] = [];
    component.save.subscribe((v) => saved.push(v));
    component.submit();
    expect(saved).toHaveLength(0);
  });

  it('submit() emits the aggregated value when the form is valid', () => {
    const saved: OAuthScope[] = [];
    component.save.subscribe((v) => saved.push(v));
    component.signalForm.get('code')?.setValue('read');
    component.signalForm.get('name')?.setValue('Read access');

    component.submit();

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ code: 'read', name: 'Read access' });
  });
});
