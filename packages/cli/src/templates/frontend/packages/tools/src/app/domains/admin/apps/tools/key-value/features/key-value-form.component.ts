/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 *
 * #region AI customizations
 * Rich per-type value form: renders the `value` control differently based on
 * the selected `type` (BOOLEAN → switch, NUMBER → number input,
 * OBJECT/ARRAY → JSON textarea with validation, DATE/TIME/TIMESTAMP → date/time inputs,
 * SECRET → password + reveal toggle, STRING → text input).
 * The `type` selector shows i18n'd options (from tools BC scope).
 * #endregion AI customizations
 */
import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type ToolsKeyValue, ToolsKeyValueTypeEnum } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-key-value-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmSwitchImports,
    HlmSelectImports,
    HlmButtonImports,
    NgIcon,
  ],
  providers: [provideTranslocoScope('tools'), provideIcons({ lucideEye, lucideEyeOff })],
  styles: [
    `
      /* SECRET masking WITHOUT type=password. A type=password input makes Chrome
         treat the form as a login: it injects ::-webkit-credentials-auto-fill-button
         (which Chrome forbids hiding via CSS) over our reveal toggle and autofills
         saved credentials into the sibling "key" field. Masking a type=text input via
         -webkit-text-security avoids all of that. Covers Chromium/WebKit (panel target);
         Firefox lacks support and would show the value — acceptable for this admin panel. */
      .secret-masked {
        -webkit-text-security: disc;
      }
    `,
  ],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="key-value-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <!-- key -->
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('tools.key-value.Key') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="key"
            aria-required="true"
            [formField]="signalForm.key"
            hlmInput
          />
          @for (error of signalForm.key().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <!-- type selector with i18n'd options -->
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.key-value.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.type">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="type"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.key-value.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ARRAY">
                {{ t('tools.key-value.Type.ARRAY') }}
              </hlm-select-item>
              <hlm-select-item value="BOOLEAN">
                {{ t('tools.key-value.Type.BOOLEAN') }}
              </hlm-select-item>
              <hlm-select-item value="DATE">
                {{ t('tools.key-value.Type.DATE') }}
              </hlm-select-item>
              <hlm-select-item value="NUMBER">
                {{ t('tools.key-value.Type.NUMBER') }}
              </hlm-select-item>
              <hlm-select-item value="OBJECT">
                {{ t('tools.key-value.Type.OBJECT') }}
              </hlm-select-item>
              <hlm-select-item value="SECRET">
                {{ t('tools.key-value.Type.SECRET') }}
              </hlm-select-item>
              <hlm-select-item value="STRING">
                {{ t('tools.key-value.Type.STRING') }}
              </hlm-select-item>
              <hlm-select-item value="TIME">
                {{ t('tools.key-value.Type.TIME') }}
              </hlm-select-item>
              <hlm-select-item value="TIMESTAMP">
                {{ t('tools.key-value.Type.TIMESTAMP') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <!-- value — renders differently by type -->
        @switch (currentType()) {
          <!-- BOOLEAN → switch/toggle -->
          @case ('BOOLEAN') {
            <hlm-field class="col-span-12 pt-9 md:col-span-12">
              <label
                class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
                hlmFieldLabel
              >
                <hlm-switch
                  class="mr-2"
                  [checked]="booleanValue()"
                  inputId="value-boolean"
                  (checkedChange)="setBooleanValue($event)"
                />
                {{ t('tools.key-value.Value') }}
              </label>
              <!-- The switch is not bound through [formField] (boolean vs string value), so the
                   field has no control and the error is shown explicitly once the user acted. -->
              @for (error of signalForm.value().errors(); track error.kind) {
                <hlm-field-error
                  [forceShow]="signalForm.value().touched()"
                  [validator]="error.kind"
                >
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }

          <!-- NUMBER → numeric input -->
          @case ('NUMBER') {
            <hlm-field class="col-span-12 md:col-span-6">
              <label hlmFieldLabel>
                {{ t('tools.key-value.Value') }}
              </label>
              <input
                id="value-number"
                type="number"
                [formField]="signalForm.value"
                hlmInput
              />
              @for (error of signalForm.value().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }

          <!-- OBJECT / ARRAY → JSON textarea with inline validation -->
          @case ('OBJECT') {
            <hlm-field class="col-span-12 md:col-span-12">
              <label hlmFieldLabel>
                {{ t('tools.key-value.Value') }}
              </label>
              <textarea
                id="value-json"
                class="font-mono"
                [formField]="signalForm.value"
                [placeholder]="t('tools.key-value.JsonEditorPlaceholder')"
                hlmTextarea
              ></textarea>
              @if (isJsonInvalid()) {
                <hlm-field-error>
                  {{ t('tools.key-value.InvalidJson') }}
                </hlm-field-error>
              }
              @for (error of signalForm.value().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }

          @case ('ARRAY') {
            <hlm-field class="col-span-12 md:col-span-12">
              <label hlmFieldLabel>
                {{ t('tools.key-value.Value') }}
              </label>
              <textarea
                id="value-json-array"
                class="font-mono"
                [formField]="signalForm.value"
                [placeholder]="t('tools.key-value.JsonEditorPlaceholder')"
                hlmTextarea
              ></textarea>
              @if (isJsonInvalid()) {
                <hlm-field-error>
                  {{ t('tools.key-value.InvalidJson') }}
                </hlm-field-error>
              }
              @for (error of signalForm.value().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }

          <!-- DATE → date input -->
          @case ('DATE') {
            <hlm-field class="col-span-12 md:col-span-4">
              <label hlmFieldLabel>
                {{ t('tools.key-value.Value') }}
              </label>
              <input
                id="value-date"
                type="date"
                [formField]="signalForm.value"
                hlmInput
              />
              @for (error of signalForm.value().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }

          <!-- TIME → time input -->
          @case ('TIME') {
            <hlm-field class="col-span-12 md:col-span-4">
              <label hlmFieldLabel>
                {{ t('tools.key-value.Value') }}
              </label>
              <input
                id="value-time"
                type="time"
                [formField]="signalForm.value"
                hlmInput
              />
              @for (error of signalForm.value().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }

          <!-- TIMESTAMP → datetime-local input -->
          @case ('TIMESTAMP') {
            <hlm-field class="col-span-12 md:col-span-6">
              <label hlmFieldLabel>
                {{ t('tools.key-value.Value') }}
              </label>
              <input
                id="value-datetime"
                type="datetime-local"
                [formField]="signalForm.value"
                hlmInput
              />
              @for (error of signalForm.value().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }

          <!-- SECRET → password input with reveal toggle -->
          @case ('SECRET') {
            <hlm-field class="col-span-12 md:col-span-6">
              <label hlmFieldLabel>
                {{ t('tools.key-value.Value') }}
              </label>
              <div class="relative flex items-center">
                <input
                  id="value-secret"
                  type="text"
                  class="pr-10"
                  [class.secret-masked]="!showValue()"
                  [formField]="signalForm.value"
                  [placeholder]="
                    keepsStoredSecret() ? t('tools.key-value.KeepSecretPlaceholder') : ''
                  "
                  autocomplete="off"
                  hlmInput
                />
                <button
                  type="button"
                  class="absolute inset-y-0 right-2 my-auto h-8 p-1"
                  [attr.aria-label]="
                    showValue() ? t('tools.key-value.HideValue') : t('tools.key-value.ShowValue')
                  "
                  hlmBtn
                  variant="ghost"
                  size="sm"
                  (click)="toggleShowValue()"
                >
                  <ng-icon [name]="showValue() ? 'lucideEyeOff' : 'lucideEye'" />
                </button>
              </div>
              @if (keepsStoredSecret()) {
                <p class="text-muted-foreground text-xs">
                  {{ t('tools.key-value.KeepSecretHint') }}
                </p>
              }
              @for (error of signalForm.value().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }

          <!-- STRING (default) → text input -->
          @default {
            <hlm-field class="col-span-12 md:col-span-12">
              <label hlmFieldLabel>
                {{ t('tools.key-value.Value') }}
              </label>
              <input
                id="value"
                [formField]="signalForm.value"
                hlmInput
              />
              @for (error of signalForm.value().errors(); track error.kind) {
                <hlm-field-error [validator]="error.kind">
                  {{ error | validationMessage }}
                </hlm-field-error>
              }
            </hlm-field>
          }
        }

        <!-- isCached -->
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isCached"
              inputId="isCached"
            />
            {{ t('tools.key-value.IsCached') }}
          </label>
        </hlm-field>

        <!-- isActive -->
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('tools.key-value.IsActive') }}
          </label>
        </hlm-field>

        <!-- description -->
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.key-value.Description') }}
          </label>
          <textarea
            id="description"
            [formField]="signalForm.description"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.description().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class KeyValueFormComponent {
  // inputs
  readonly initial = input<ToolsKeyValue | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ToolsKeyValue>();
  readonly cancel = output<void>();

  // form model
  protected readonly model = linkedSignal<{
    id: string | null;
    key: string;
    type: string | null;
    value: string;
    isCached: boolean;
    isActive: boolean;
    description: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      key: init?.key ?? '',
      type: init?.type ?? null,
      // The API never returns a SECRET value; start empty even if a row carried one.
      value: init?.type === ToolsKeyValueTypeEnum.SECRET ? '' : (init?.value ?? ''),
      isCached: init?.isCached ?? false,
      isActive: init?.isActive ?? true,
      description: init?.description ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.key);
    maxLength(path.key, 64);
    required(path.type);
    // Entering or leaving SECRET needs a new value: the stored one cannot be reused.
    required(path.value, { when: () => this.secretBoundaryCrossed() });
  });

  // #region customizations
  /** Type of the stored record in edit mode, null in new mode. */
  private readonly storedType = computed(() =>
    this.mode() === 'edit' ? (this.initial()?.type ?? null) : null,
  );

  /** The edited type enters or leaves SECRET compared with the stored one. */
  readonly secretBoundaryCrossed = computed(() => {
    const stored = this.storedType();
    if (stored === null) return false;
    return (
      (stored === ToolsKeyValueTypeEnum.SECRET) !==
      (this.signalForm.type().value() === ToolsKeyValueTypeEnum.SECRET)
    );
  });

  /** Edited record is a stored SECRET that keeps its type: an empty value keeps the secret. */
  readonly keepsStoredSecret = computed(
    () =>
      this.storedType() === ToolsKeyValueTypeEnum.SECRET &&
      this.signalForm.type().value() === ToolsKeyValueTypeEnum.SECRET,
  );
  // #endregion customizations

  // ── Rich per-type value form ────────────────────────────────────────────────

  /** Currently selected type, null when no type has been chosen yet. */
  readonly currentType = computed(
    () => (this.signalForm.type().value() as ToolsKeyValueTypeEnum | null) ?? null,
  );

  /** Controls password/text mode of the SECRET value input. */
  readonly showValue = signal(false);

  /**
   * True when the current type requires JSON (OBJECT or ARRAY) and the
   * current value string is non-empty but not valid JSON.
   */
  readonly isJsonInvalid = computed(() => {
    const type = this.currentType();
    if (type !== ToolsKeyValueTypeEnum.OBJECT && type !== ToolsKeyValueTypeEnum.ARRAY) {
      return false;
    }
    const raw = this.signalForm.value().value();
    if (!raw || raw.trim() === '') return false;
    try {
      JSON.parse(raw);
      return false;
    } catch {
      return true;
    }
  });

  /** Derived boolean representation of the value field for BOOLEAN type. */
  readonly booleanValue = computed(() => this.signalForm.value().value() === 'true');

  toggleShowValue(): void {
    this.showValue.update((v) => !v);
  }

  /** Sets the value field as the string representation of a boolean. */
  setBooleanValue(checked: boolean): void {
    const field = this.signalForm.value();
    field.value.set(checked ? 'true' : 'false');
    // Not bound through [formField], so nothing marks the user's edit: Save waits for a dirty form.
    field.markAsDirty();
    field.markAsTouched();
  }

  submit(): void {
    if (this.isJsonInvalid()) return;
    submit(this.signalForm, async () => {
      // An empty value on a kept SECRET means "keep the stored secret": do not send it.
      const { value, ...rest } = this.model();
      const payload = this.keepsStoredSecret() && value === '' ? rest : { ...rest, value };
      this.save.emit(payload as unknown as ToolsKeyValue);
    });
  }
}
