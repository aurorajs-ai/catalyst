import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SignupForm } from './signup-form';

/**
 * Signal Forms migration (Angular 22). Verifies the compat bridge on the
 * hand-written sign-up form: @angular/forms/signals rules (required, email,
 * minLength) drive each SignalFormControl, while the cross-field password match
 * stays a classic group-level validator. The template is not rendered (no
 * detectChanges) so RouterLink/icons need no real wiring — only the form model
 * is exercised.
 */
describe('SignupForm (Signal Forms migration)', () => {
  let fixture: ComponentFixture<SignupForm>;
  let component: SignupForm;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SignupForm],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(SignupForm);
    component = fixture.componentInstance;
  });

  it('starts invalid with required errors on every field', () => {
    expect(component.form.get('name')?.errors).toEqual({ required: expect.anything() });
    expect(component.form.get('email')?.errors).toEqual({ required: expect.anything() });
    expect(component.form.invalid).toBe(true);
  });

  it('flags an invalid email with the Signal Forms "email" kind', () => {
    component.form.get('email')?.setValue('not-an-email');
    expect(Object.keys(component.form.get('email')?.errors ?? {})).toContain('email');
  });

  it('flags a short password with the Signal Forms "minLength" kind', () => {
    component.form.get('password')?.setValue('short');
    expect(Object.keys(component.form.get('password')?.errors ?? {})).toContain('minLength');
  });

  it('raises the group-level passwordMismatch error when passwords differ', () => {
    component.form.get('name')?.setValue('Jane Doe');
    component.form.get('email')?.setValue('jane@example.com');
    component.form.get('password')?.setValue('supersecret');
    component.form.get('confirmPassword')?.setValue('different');
    expect(component.form.errors?.['passwordMismatch']).toBe(true);
    expect(component.form.invalid).toBe(true);
  });

  it('is valid when all fields pass and the passwords match', () => {
    component.form.get('name')?.setValue('Jane Doe');
    component.form.get('email')?.setValue('jane@example.com');
    component.form.get('password')?.setValue('supersecret');
    component.form.get('confirmPassword')?.setValue('supersecret');
    expect(component.form.errors).toBeNull();
    expect(component.form.valid).toBe(true);
  });
});
