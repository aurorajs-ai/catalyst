import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { AuthenticationService } from '@aurora';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGithub } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';

@Component({
  selector: 'app-login-form',
  imports: [FormField, RouterLink, HlmFieldImports, HlmInputImports, HlmButtonImports, NgIcon],
  providers: [provideIcons({ lucideGithub })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="login($event)">
      <hlm-field-group>
        <div class="flex flex-col items-center gap-1 text-center">
          <h1 class="text-2xl font-bold">Login to your account</h1>
          <p class="text-muted-foreground text-sm text-balance">
            Enter your email below to login to your account
          </p>
        </div>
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
            [formField]="loginForm.email"
            hlmInput
            autocomplete="email"
            placeholder="admin&#64;example.com"
          />
          @if (loginForm.email().touched() && loginForm.email().invalid()) {
            <hlm-field-error>
              {{ loginForm.email().errors()[0].message }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field>
          <div class="flex items-center">
            <label
              hlmFieldLabel
              for="password"
            >
              Password
            </label>
            <a
              class="ml-auto text-sm underline-offset-4 hover:underline"
              hlmFieldDescription
              routerLink="."
            >
              Forgot password?
            </a>
          </div>
          <input
            id="password"
            type="password"
            [formField]="loginForm.password"
            hlmInput
            autocomplete="current-password"
          />
          @if (loginForm.password().touched() && loginForm.password().invalid()) {
            <hlm-field-error>
              {{ loginForm.password().errors()[0].message }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field>
          <button
            type="submit"
            [disabled]="loginForm().invalid()"
            hlmBtn
          >
            Login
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
            Login with GitHub
          </button>
          <p
            class="text-center"
            hlmFieldDescription
          >
            Don't have an account?
            <a routerLink="/auth/sign-up">Sign up</a>
          </p>
        </hlm-field>
      </hlm-field-group>
    </form>
  `,
})
export class LoginForm {
  private readonly authenticationService = inject(AuthenticationService);

  readonly loginModel = signal({
    email: '',
    password: '',
  });

  readonly loginForm = form(this.loginModel, (f) => {
    required(f.email, { message: 'Email is required.' });
    email(f.email, { message: 'Enter a valid email address.' });
    required(f.password, { message: 'Password is required.' });
    minLength(f.password, 8, { message: 'Password must be at least 8 characters long.' });
  });

  login(event: Event) {
    event.preventDefault();
    if (this.loginForm().valid()) {
      console.log('Login model:', this.loginModel());
      this.authenticationService.signIn(this.loginModel()).subscribe({
        next: (resp) => {
          console.log('Login successful', resp);
        },
        error: (err) => {
          console.error('Login failed', err);
        },
      });
    }
  }
}
