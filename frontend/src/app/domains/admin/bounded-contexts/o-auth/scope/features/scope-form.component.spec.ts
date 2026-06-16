import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type OAuthScope } from '@src/src/app/aurora.types';
import { ScopeFormComponent } from './scope-form.component';

/**
 * Pilot for the Angular 22 Signal Forms migration. These tests prove the
 * Signal Forms validation rules (`required`, `maxLength`) drive the validity
 * and error `kind` of the `FieldTree` fields. The component template is
 * intentionally NOT rendered (no `detectChanges`) so the lazy transloco scope
 * loader is never invoked — only the form model is exercised.
 *
 * Field access pattern: `signalForm.fieldName().errors()` for errors,
 * `signalForm.fieldName().value.set(v)` for setting values.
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
    const codeErrors = component.signalForm.code().errors();
    const nameErrors = component.signalForm.name().errors();
    expect(codeErrors.some((e) => e.kind === 'required')).toBe(true);
    expect(nameErrors.some((e) => e.kind === 'required')).toBe(true);
    expect(component.signalForm.code().invalid()).toBe(true);
  });

  it('becomes valid once required fields hold values within their length limits', () => {
    component.signalForm.code().value.set('read');
    component.signalForm.name().value.set('Read access');
    expect(component.signalForm.code().errors()).toHaveLength(0);
    expect(component.signalForm.name().errors()).toHaveLength(0);
  });

  it('flags a maxLength violation with the Signal Forms "maxLength" kind', () => {
    component.signalForm.code().value.set('x'.repeat(65));
    const errors = component.signalForm.code().errors();
    expect(errors.some((e) => e.kind === 'maxLength')).toBe(true);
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
    component.signalForm.code().value.set('read');
    component.signalForm.name().value.set('Read access');

    component.submit();

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ code: 'read', name: 'Read access' });
  });
});
