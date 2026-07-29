/**
 * Stories for <aurora-password-input>.
 *
 * NOTE: `formField` is `input.required<FieldTree<string>>()` and requires an
 * Angular injection context (Signal Forms `form()` uses `inject()` internally).
 * Stories therefore use a thin proxy host component that creates the form
 * inside the component class — see `ProxyHost` below.
 *
 * Storybook is NOT installed in this project; these files are structured
 * TypeScript documentation consumed by humans and Claude. See
 * `frontend/src/@aurora/story.types.ts` for the shim rationale.
 */

import { Component, input, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import type { Meta, StoryObj } from '../../story.types';
import { AuroraPasswordInput } from './password-input.component';

// ─── Proxy host ───────────────────────────────────────────────────────────────

/**
 * Thin host that wires a real Signal Forms field to <aurora-password-input>.
 * Required because `FieldTree<string>` is created via `form()` which calls
 * `inject()` and must run inside an Angular injection context.
 *
 * When Storybook is reintroduced, replace this proxy with a proper
 * `applicationConfig` / `moduleMetadata` decorator that provides the form
 * via a service or initializer.
 */
@Component({
  selector: 'aurora-password-input-proxy',
  imports: [AuroraPasswordInput],
  template: `
    <aurora-password-input
      [formField]="passwordField"
      [inputId]="inputId()"
      [autocomplete]="autocomplete()"
      [showGenerate]="showGenerate()"
      [showPasswordLabel]="showPasswordLabel()"
      [hidePasswordLabel]="hidePasswordLabel()"
      [generatePasswordLabel]="generatePasswordLabel()"
      (generated)="lastGenerated = $event"
    />
    @if (lastGenerated) {
      <p class="text-muted-foreground mt-1 text-xs">Last generated: {{ lastGenerated }}</p>
    }
  `,
})
class ProxyHost {
  readonly inputId = input<string>('demo-password');
  readonly autocomplete = input<string>('new-password');
  readonly showGenerate = input<boolean>(true);
  readonly showPasswordLabel = input<string>('Show password');
  readonly hidePasswordLabel = input<string>('Hide password');
  readonly generatePasswordLabel = input<string>('Generate password');

  /** Real Signal Forms form — created in component class (injection context). */
  private readonly passwordForm = form(signal({ password: '' }));
  readonly passwordField = this.passwordForm.password;

  lastGenerated = '';
}

// ─── Meta ─────────────────────────────────────────────────────────────────────

type Story = StoryObj<ProxyHost>;

const meta: Meta<ProxyHost> = {
  title: '@aurora/components/password-input',
  component: ProxyHost,
  tags: ['autodocs'],
  argTypes: {
    inputId: {
      control: 'text',
      description:
        'Forwarded to the underlying `<input id>` so an external `<label for>` can reference it.',
    },
    autocomplete: {
      control: 'text',
      description: 'HTML autocomplete attribute forwarded to the inner `<input>`.',
    },
    showGenerate: {
      control: 'boolean',
      description:
        'When `false`, the generate (refresh) button is hidden. The eye toggle is always visible.',
    },
    showPasswordLabel: {
      control: 'text',
      description: 'aria-label for the eye button when the password is hidden.',
    },
    hidePasswordLabel: {
      control: 'text',
      description: 'aria-label for the eye button when the password is revealed.',
    },
    generatePasswordLabel: {
      control: 'text',
      description: 'aria-label for the generate button.',
    },
  },
  args: {
    inputId: 'demo-password',
    autocomplete: 'new-password',
    showGenerate: true,
    showPasswordLabel: 'Show password',
    hidePasswordLabel: 'Hide password',
    generatePasswordLabel: 'Generate password',
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Use as the input control for any password field in a Signal Forms form. Renders the eye-toggle and optional generate button INSIDE the input frame; icons are self-contained (no host icon wiring needed).',
      whenNot:
        'Not a standalone field — it must be wrapped in `<hlm-field>` with an external label and `<hlm-field-error>` for validation messages. For a password strength indicator pair it with `<au-hlm-password-strength>` as a sibling cell.',
    },
  },
};

export default meta;

// ─── Default (eye + generate) ─────────────────────────────────────────────────

export const Default: Story = {
  name: 'Default (eye + generate)',
  args: {
    showGenerate: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Full variant: eye-toggle reveals/hides the typed value; generate button produces a 10-character password that excludes visually ambiguous characters (I, O, l, 0, 1). A future `play` interaction would: click generate → assert the input value is non-empty and visible; click eye → assert type reverts to "password".',
      },
    },
  },
};

// ─── Eye-only (no generate) ───────────────────────────────────────────────────

export const EyeOnly: Story = {
  name: 'Eye-only (showGenerate=false)',
  args: {
    showGenerate: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'When `showGenerate=false` the generate button is removed and only the eye-toggle remains. Use this variant for "confirm password" / "repeat password" fields where generating a new value would cause a mismatch.',
      },
    },
  },
};

// ─── Translated labels (Spanish) ─────────────────────────────────────────────

export const TranslatedLabels: Story = {
  name: 'Translated labels (Spanish)',
  args: {
    showPasswordLabel: 'Mostrar contraseña',
    hidePasswordLabel: 'Ocultar contraseña',
    generatePasswordLabel: 'Generar contraseña',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates that all three chrome labels (ARIA) are overridable via inputs. In production, pass `t("ShowPassword")`, `t("HidePassword")`, `t("GeneratePassword")` from the global i18n scope (keys added in `public/i18n/{en,es}.json`).',
      },
    },
  },
};

// ─── Required-field context ───────────────────────────────────────────────────

export const RequiredContext: Story = {
  name: 'Required field context',
  args: {
    inputId: 'required-password',
    showGenerate: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Shows the component as it appears inside an `<hlm-field>` with a required label. The required asterisk and error messages are NOT rendered by this component — they belong to the surrounding `<hlm-field>` + `<hlm-field-error>`. The `[inputId]` input wires the external `<label for>` to the inner `<input id>`, satisfying WCAG 1.3.1 (Info and Relationships). A future play interaction would: submit an empty form → assert `<hlm-field-error>` is visible.',
      },
    },
  },
};
