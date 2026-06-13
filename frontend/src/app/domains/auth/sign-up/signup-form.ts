import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  AbstractControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { email, minLength, required } from '@angular/forms/signals';
import { SignalFormControl } from '@angular/forms/signals/compat';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGithub } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';

@Component({
  selector: 'app-signup-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmFieldImports,
    HlmInputImports,
    HlmButtonImports,
    NgIcon,
  ],
  providers: [provideIcons({ lucideGithub })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form
      [formGroup]="form"
      (ngSubmit)="signup()"
    >
      <hlm-field-group>
        <div class="flex flex-col items-center gap-1 text-center">
          <h1 class="text-2xl font-bold">Create your account</h1>
          <p class="text-muted-foreground text-sm text-balance">
            Fill in the form below to create your account
          </p>
        </div>
        <hlm-field>
          <label
            hlmFieldLabel
            for="name"
          >
            Full Name
          </label>
          <input
            id="name"
            type="text"
            hlmInput
            placeholder="John Doe"
            formControlName="name"
          />
          @if (form.controls.name.touched && form.controls.name.invalid) {
            <hlm-field-error>
              @if (form.controls.name.errors?.['required']) {
                Name is required.
              }
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field>
          <label
            hlmFieldLabel
            for="email"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            hlmInput
            placeholder="you&#64;example.com"
            formControlName="email"
          />
          @if (!(form.controls.email.touched && form.controls.email.invalid)) {
            <hlm-field-description>
              We'll use this to contact you. We will not share your email with anyone else.
            </hlm-field-description>
          }
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <hlm-field-error>
              @if (form.controls.email.errors?.['required']) {
                Email is required.
              }
              @if (form.controls.email.errors?.['email']) {
                Enter a valid email address.
              }
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field>
          <label
            hlmFieldLabel
            for="password"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            hlmInput
            formControlName="password"
          />
          @if (!(form.controls.password.touched && form.controls.password.invalid)) {
            <hlm-field-description>Must be at least 8 characters long.</hlm-field-description>
          }
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <hlm-field-error>
              @if (form.controls.password.errors?.['required']) {
                Password is required.
              }
              @if (form.controls.password.errors?.['minLength']) {
                Password must be at least 8 characters long.
              }
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field>
          <label
            hlmFieldLabel
            for="confirmPassword"
          >
            Confirm Password
          </label>
          <input
            id="confirmPassword"
            type="password"
            hlmInput
            formControlName="confirmPassword"
          />
          @if (
            !(
              form.controls.confirmPassword.touched &&
              (form.controls.confirmPassword.invalid || form.errors?.['passwordMismatch'])
            )
          ) {
            <hlm-field-description>Please confirm your password.</hlm-field-description>
          }
          @if (
            form.controls.confirmPassword.touched &&
            (form.controls.confirmPassword.invalid || form.errors?.['passwordMismatch'])
          ) {
            <hlm-field-error>
              @if (form.controls.confirmPassword.errors?.['required']) {
                Confirming your password is required.
              }
              @if (
                form.errors?.['passwordMismatch'] &&
                !form.controls.confirmPassword.errors?.['required']
              ) {
                Passwords must match.
              }
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field>
          <button
            type="submit"
            [disabled]="form.invalid"
            hlmBtn
          >
            Create Account
          </button>
        </hlm-field>
        <hlm-field-separator>Or continue with</hlm-field-separator>
        <hlm-field>
          <button
            type="button"
            hlmBtn
            variant="outline"
          >
            <ng-icon
              name="lucideGithub"
              class="text-xl"
            />
            Sign up with GitHub
          </button>
          <p
            class="text-center"
            hlmFieldDescription
          >
            Already have an account?
            <a routerLink="/auth/sign-in">Sign in</a>
          </p>
        </hlm-field>
      </hlm-field-group>
    </form>
  `,
})
export class SignupForm {
  // Signal Forms via the compat bridge: each field is a SignalFormControl
  // validated by @angular/forms/signals rules, kept in a plain FormGroup so the
  // Spartan CVA inputs keep binding via formControlName. The cross-field
  // password match stays a classic group-level validator (the FormGroup accepts
  // it; expressing it per-control is impossible — controls don't share a tree).
  readonly form = new FormGroup(
    {
      name: new SignalFormControl('', (path) => {
        required(path);
      }),
      email: new SignalFormControl('', (path) => {
        required(path);
        email(path);
      }),
      password: new SignalFormControl('', (path) => {
        required(path);
        minLength(path, 8);
      }),
      confirmPassword: new SignalFormControl('', (path) => {
        required(path);
      }),
    },
    { validators: passwordMatch() },
  );

  signup() {
    if (this.form.valid) {
      console.log(this.form.value);
    }
  }
}

function passwordMatch(): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const password = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return password === confirm ? null : { passwordMismatch: true };
  };
}
