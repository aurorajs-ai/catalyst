import { Component, input, output } from '@angular/core';
import { FormField, type FieldTree } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff, lucideRefreshCw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { usePasswordGenerator } from '../../composables/atoms/auth/use-password-generator';
import { usePasswordToggle } from '../../composables/atoms/auth/use-password-toggle';
import type { CreatePasswordOptions } from '../../lib/create-password';

// ─── Constants ────────────────────────────────────────────────────────────────

/**
 * Default generator configuration for <aurora-password-input>.
 *
 * Excludes the account-form's existing symbol exclude list PLUS the
 * visually ambiguous characters: I (uppercase i), O (uppercase o),
 * l (lowercase L), 0 (zero), 1 (one).
 *
 * Decision 7 (option B): length 10, strict mode, exclude ambiguous chars.
 */
const GENERATOR_DEFAULTS: CreatePasswordOptions = {
  length: 10,
  numbers: true,
  symbols: true,
  lowercase: true,
  uppercase: true,
  strict: true,
  // account-form's symbol exclude: '"\'~`^()-_=+[{]}\\|;:,<.>/'
  // + ambiguous visual chars: I O l 0 1
  exclude: '"\'~`^()-_=+[{]}\\|;:,<./>' + 'IOl01',
};

/**
 * Shared password field with eye-toggle and optional generate button.
 *
 * Icons (eye / eye-off / refresh) are positioned INSIDE the input at the
 * right edge. The component reserves right padding on the input to prevent
 * the text from sliding under the buttons.
 *
 * The component does NOT render a `<label>` or required asterisk — those
 * belong to the surrounding `<hlm-field>` + `field-label.eta` (the form
 * owns labels). It does NOT render a strength meter either.
 *
 * Styling uses ONLY Spartan semantic tokens; no raw palette (`zinc-*`, etc.).
 *
 * @example
 * ```html
 * <aurora-password-input
 *   [inputId]="'user-password'"
 *   [formField]="signalForm.user.password"
 *   [showPasswordLabel]="t('ShowPassword')"
 *   [hidePasswordLabel]="t('HidePassword')"
 *   [generatePasswordLabel]="t('GeneratePassword')"
 *   (generated)="onGeneratePassword($event)"
 * />
 * ```
 */
@Component({
  selector: 'aurora-password-input',
  imports: [FormField, NgIcon, HlmButtonImports, HlmInputImports],
  providers: [provideIcons({ lucideEye, lucideEyeOff, lucideRefreshCw })],
  host: { class: 'block' },
  template: `
    <div class="relative flex items-center">
      <!-- The actual password input. pr-16 (or pr-8 without generate) reserves
           room for the absolute-positioned icon buttons on the right. -->
      <input
        class="w-full"
        [attr.autocomplete]="autocomplete()"
        [attr.id]="inputId() || undefined"
        [attr.aria-required]="ariaRequired()"
        [class.pr-16]="showGenerate()"
        [class.pr-8]="!showGenerate()"
        [type]="toggle.type()"
        [formField]="formField()"
        hlmInput
      />

      <!-- Absolute button group — sits inside the input frame on the right -->
      <div class="absolute right-1 flex items-center gap-0.5">
        <!-- Eye: toggle password visibility -->
        <button
          data-testid="toggle-visibility"
          type="button"
          class="text-muted-foreground hover:text-foreground size-7"
          [attr.aria-label]="toggle.visible() ? hidePasswordLabel() : showPasswordLabel()"
          [attr.aria-pressed]="toggle.visible()"
          hlmBtn
          variant="ghost"
          size="icon"
          (click)="onToggle()"
        >
          <ng-icon [name]="toggle.visible() ? 'lucideEyeOff' : 'lucideEye'" />
        </button>

        <!-- Generate: create a new password (conditionally rendered) -->
        @if (showGenerate()) {
          <button
            data-testid="generate-password"
            type="button"
            class="text-muted-foreground hover:text-foreground size-7"
            [attr.aria-label]="generatePasswordLabel()"
            hlmBtn
            variant="ghost"
            size="icon"
            (click)="onGenerate()"
          >
            <ng-icon name="lucideRefreshCw" />
          </button>
        }
      </div>
    </div>
  `,
})
export class AuroraPasswordInput {
  // ─── Inputs ────────────────────────────────────────────────────────────────

  /** Signal Forms field handle. The component writes into it on generate. */
  readonly formField = input.required<FieldTree<string>>();

  /** Maps to the underlying `<input id>` attribute (for external `<label for>`). */
  readonly inputId = input<string>();

  /**
   * Forwarded to the `<input aria-required>` attribute — the host decides, this is a passthrough.
   * Unbound (not `false`): several existing consumers (account-form, application-form,
   * partner-contact-form(-embed), legal-entity-form) never set it, and `[formField]` already sets
   * the native `required` from the Signal Forms schema — an explicit `aria-required="false"` on
   * every one of them would contradict that.
   */
  readonly ariaRequired = input<boolean | undefined>();

  /** Forwarded to the `<input autocomplete>` attribute. */
  readonly autocomplete = input<string>('new-password');

  /** Partial overrides merged on top of the built-in generator defaults. */
  readonly generatorOptions = input<Partial<CreatePasswordOptions>>();

  /** Show the generate (refresh) button. Defaults to true. */
  readonly showGenerate = input<boolean>(true);

  // ─── Chrome labels (ARIA) ──────────────────────────────────────────────────

  /** aria-label for the eye button when the password is hidden. */
  readonly showPasswordLabel = input<string>('Show password');

  /** aria-label for the eye button when the password is revealed. */
  readonly hidePasswordLabel = input<string>('Hide password');

  /** aria-label for the generate button. */
  readonly generatePasswordLabel = input<string>('Generate password');

  // ─── Output ────────────────────────────────────────────────────────────────

  /**
   * Emitted when the user generates a new password.
   * The host can use this to replicate the value to other fields
   * (e.g. `repeatPassword`).
   */
  readonly generated = output<string>();

  // ─── Internal state ────────────────────────────────────────────────────────

  protected readonly toggle = usePasswordToggle();

  // ─── Handlers ──────────────────────────────────────────────────────────────

  protected onToggle(): void {
    this.toggle.toggle();
  }

  protected onGenerate(): void {
    const overrides = this.generatorOptions();
    const options: CreatePasswordOptions = { ...GENERATOR_DEFAULTS, ...overrides };

    const generator = usePasswordGenerator(options);
    const newPassword = generator.generate();

    // Write the new value into the Signal Forms field.
    // FieldTree<string>() → FieldState<string>; .value is WritableSignal<string>.
    this.formField()().value.set(newPassword);

    // Reveal the generated password so the user can see it.
    if (!this.toggle.visible()) {
      this.toggle.toggle();
    }

    this.generated.emit(newPassword);
  }
}
