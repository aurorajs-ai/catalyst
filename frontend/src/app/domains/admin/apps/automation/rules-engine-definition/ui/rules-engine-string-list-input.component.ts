import { booleanAttribute, Component, input, output, signal } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideX } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { isValidEmail } from '../data-access';

type StringListError = { kind: 'DUPLICATE' | 'INVALID_EMAIL'; value: string };

let nextId = 0;

/**
 * Edits a list of distinct strings: the allowed values of a column and the recipients of an
 * email-list parameter. A rejected entry stays in the box so the user can fix it.
 */
@Component({
  selector: 'automation-rules-engine-string-list-input',
  providers: [provideTranslocoScope('automation'), provideIcons({ lucidePlus, lucideX })],
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmBadgeImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      class="flex flex-col gap-2"
    >
      @if (values().length > 0) {
        <ul
          class="flex flex-wrap gap-1.5"
          [attr.aria-label]="ariaLabel()"
        >
          @for (value of values(); track value) {
            <li
              variant="secondary"
              hlmBadge
            >
              {{ value }}
              <button
                type="button"
                [attr.aria-label]="
                  t('automation.rules-engine-definition.StringListRemove', { value })
                "
                [disabled]="disabled()"
                variant="ghost"
                size="icon-xs"
                hlmBtn
                (click)="remove(value)"
              >
                <ng-icon name="lucideX" />
              </button>
            </li>
          }
        </ul>
      }
      <div class="flex gap-2">
        <input
          [attr.aria-describedby]="error() ? errorId : null"
          [attr.aria-invalid]="error() ? 'true' : null"
          [attr.aria-label]="ariaLabel()"
          [disabled]="disabled()"
          [id]="inputId()"
          [placeholder]="
            validateEmail()
              ? t('automation.rules-engine-definition.StringListEmailPlaceholder')
              : t('automation.rules-engine-definition.StringListPlaceholder')
          "
          [value]="draft()"
          hlmInput
          (input)="onInput($event)"
          (keydown.enter)="onEnter($event)"
        />
        <button
          data-testid="add"
          type="button"
          [disabled]="disabled()"
          variant="outline"
          hlmBtn
          (click)="add()"
        >
          <ng-icon name="lucidePlus" />
          {{ t('automation.rules-engine-definition.StringListAdd') }}
        </button>
      </div>
      @if (error(); as error) {
        <hlm-field-error [id]="errorId">
          @if (error.kind === 'DUPLICATE') {
            {{
              t('automation.rules-engine-definition.StringListDuplicate', { value: error.value })
            }}
          } @else {
            {{
              t('automation.rules-engine-definition.StringListInvalidEmail', { value: error.value })
            }}
          }
        </hlm-field-error>
      }
    </div>
  `,
})
export class RulesEngineStringListInput {
  readonly values = input.required<readonly string[]>();
  /** Rejects entries that are not an email address, with the same check the draft validation uses. */
  readonly validateEmail = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input.required<string>();
  readonly inputId = input<string>();

  readonly valuesChange = output<string[]>();

  protected readonly draft = signal('');
  protected readonly error = signal<StringListError | null>(null);
  protected readonly errorId = `rules-engine-string-list-error-${nextId++}`;

  protected onInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
    this.error.set(null);
  }

  protected onEnter(event: Event): void {
    // Enter inside a form must add the entry, not submit the definition.
    event.preventDefault();
    this.add();
  }

  protected add(): void {
    const value = this.draft().trim();

    if (this.disabled() || value === '') {
      return;
    }

    if (this.values().includes(value)) {
      this.error.set({ kind: 'DUPLICATE', value });

      return;
    }

    if (this.validateEmail() && !isValidEmail(value)) {
      this.error.set({ kind: 'INVALID_EMAIL', value });

      return;
    }

    this.valuesChange.emit([...this.values(), value]);
    this.draft.set('');
  }

  protected remove(value: string): void {
    this.valuesChange.emit(this.values().filter((candidate) => candidate !== value));
  }
}
