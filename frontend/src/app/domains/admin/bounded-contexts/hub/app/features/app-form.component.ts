/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED (H1): added redirectUri field + UUID pre-generation for id/applicationId.
 * MANUALLY MAINTAINED (H2 — add-hub-app-edit):
 *   - Added HlmSwitch for isActive boolean field.
 *   - In edit mode: code control is disabled (immutable client_id, BR-HUB-APP-012); redirectUri
 *     is hidden and its validators are cleared (create-only OAuth provisioning field).
 * MANUALLY MAINTAINED (H3 — color-picker):
 *   - Removed sort field from template and FormGroup (order managed via drag-and-drop in launchpad).
 *   - icon field expanded to col-span-12 md:col-span-9 to fill the freed space.
 *   - color input replaced with <au-color-picker> wired via [value] + (valueChange).
 *   - Added valueChanges → markForCheck() bridge so the picker refreshes on form reset in
 *     OnPush. Same pattern as client-form.component.ts (established precedent in this project).
 */
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ColorPickerImports, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type HubApp } from '@src/src/app/aurora.types';

/** Validates that the value is an absolute http(s) URL without a fragment. */
function absoluteHttpUrl(control: AbstractControl): ValidationErrors | null {
  const val = control.value as string;
  if (!val) return null; // let Validators.required handle empty
  try {
    const url = new URL(val);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { absoluteHttpUrl: true };
    }
    if (url.hash) {
      return { absoluteHttpUrl: true };
    }
    return null;
  } catch {
    return { absoluteHttpUrl: true };
  }
}

@Component({
  selector: 'au-app-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
    ColorPickerImports,
  ],
  providers: [provideTranslocoScope('hub')],
  template: `
    <ng-container *transloco="let t; scope: 'hub'">
      <!-- #region AURORA:FORM-FIELDS-START -->
      <form
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        [formGroup]="signalForm"
        (ngSubmit)="submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="code"
          >
            {{ t('hub.app.Code') }}
            @if (mode() === 'new') {
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            }
          </label>
          <input
            id="code"
            [attr.aria-required]="mode() === 'new'"
            hlmInput
            formControlName="code"
            maxlength="64"
          />
          <hlm-field-error>
            {{ $safeNavigationMigration(signalForm.get('code')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="name"
          >
            {{ t('hub.app.Name') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="name"
            aria-required="true"
            hlmInput
            formControlName="name"
            maxlength="128"
          />
          <hlm-field-error>
            {{ $safeNavigationMigration(signalForm.get('name')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12">
          <label
            hlmLabel
            for="url"
          >
            {{ t('hub.app.Url') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="url"
            aria-required="true"
            hlmInput
            formControlName="url"
            maxlength="2046"
          />
          <hlm-field-error>
            {{ $safeNavigationMigration(signalForm.get('url')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12">
          <label
            hlmLabel
            for="description"
          >
            {{ t('hub.app.Description') }}
          </label>
          <input
            id="description"
            hlmInput
            formControlName="description"
          />
          <hlm-field-error>
            {{
              $safeNavigationMigration(signalForm.get('description')?.errors) | validationMessage
            }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-9">
          <label
            hlmLabel
            for="icon"
          >
            {{ t('hub.app.Icon') }}
          </label>
          <input
            id="icon"
            [placeholder]="t('hub.app.IconPlaceholder')"
            hlmInput
            formControlName="icon"
            maxlength="2046"
          />
          <hlm-field-error>
            {{ $safeNavigationMigration(signalForm.get('icon')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="color"
          >
            {{ t('hub.app.Color') }}
          </label>
          <au-color-picker
            [value]="signalForm.controls['color'].value"
            [placeholder]="'#3B82F6'"
            inputId="color"
            (valueChange)="signalForm.controls['color'].setValue($event)"
          />
          <hlm-field-error>
            {{ $safeNavigationMigration(signalForm.get('color')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <!-- MANUALLY MAINTAINED (H1): redirectUri required for OAuth provisioning (new mode only) -->
        @if (mode() === 'new') {
          <hlm-field class="col-span-12">
            <label
              hlmLabel
              for="redirectUri"
            >
              {{ t('hub.app.RedirectUri') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="redirectUri"
              aria-required="true"
              [placeholder]="t('hub.app.RedirectUriPlaceholder')"
              hlmInput
              formControlName="redirectUri"
            />
            <p hlmFieldDescription>{{ t('hub.app.RedirectUriHint') }}</p>
            <hlm-field-error>
              {{
                $safeNavigationMigration(signalForm.get('redirectUri')?.errors) | validationMessage
              }}
            </hlm-field-error>
          </hlm-field>
        }

        <!-- MANUALLY MAINTAINED (H2): isActive switch -->
        <hlm-field class="col-span-12 pt-5 md:col-span-6">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              class="mr-2"
              inputId="isActive"
              formControlName="isActive"
            />
            {{ t('hub.app.IsActive') }}
          </label>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class AppFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);

  // inputs
  readonly initial = input<HubApp | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<HubApp>();
  readonly cancel = output<void>();

  readonly signalForm: FormGroup = this.fb.group({
    // MANUALLY MAINTAINED (H1): id and applicationId are pre-generated UUIDs
    id: [crypto.randomUUID()],
    applicationId: [crypto.randomUUID()],
    code: ['', [Validators.required, Validators.maxLength(64)]],
    name: ['', [Validators.required, Validators.maxLength(128)]],
    url: ['', [Validators.required, Validators.maxLength(2046)]],
    description: [null],
    icon: [null],
    color: [null],
    // MANUALLY MAINTAINED (H1): redirectUri for OAuth provisioning (new mode only)
    redirectUri: ['', [Validators.required, absoluteHttpUrl]],
    isActive: [true],
  });

  constructor() {
    // Bridge FormControl.valueChanges to OnPush change detection. au-color-picker uses
    // [value]/(valueChange) bindings instead of formControlName, so it doesn't subscribe
    // to value changes through Angular's reactive-forms directive. Without this, the
    // form's effect-driven reset() in edit mode silently leaves the picker view stale.
    // Same pattern as client-form.component.ts (established precedent in this project).
    this.signalForm.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cdr.markForCheck());

    effect(() => {
      const init = this.initial();
      const currentMode = this.mode();

      if (init) {
        this.signalForm.reset(init);
      }

      if (currentMode === 'edit') {
        // code is the OAuth client_id — immutable after registration (BR-HUB-APP-012).
        // Disabling the control excludes it from form.value, so it is never sent in the payload.
        this.signalForm.get('code')?.disable();

        // redirectUri is a create-only provisioning field — not stored on HubApp and NOT part
        // of HubUpdateAppByIdInput: if it travels in form.value the mutation fails with a
        // GraphQL 400. Disabling drops it from form.value AND from validation.
        this.signalForm.get('redirectUri')?.disable();
      } else {
        this.signalForm.get('code')?.enable();
        this.signalForm.get('redirectUri')?.enable();
      }
    });
  }

  submit(): void {
    if (this.signalForm.invalid) {
      this.signalForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.signalForm.value as HubApp);
  }
}
