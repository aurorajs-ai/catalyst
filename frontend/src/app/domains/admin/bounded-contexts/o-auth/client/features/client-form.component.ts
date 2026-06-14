/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { Component, effect, input, output, signal } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  MultipleSearchSelect,
  SignalValidationMessagePipe,
  ToOptionsPipe,
  type Option,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type OAuthApplication, type OAuthClient } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-client-form',
  imports: [
    FormField,
    TranslocoDirective,
    SignalValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
    HlmSelectImports,
    MultipleSearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('o-auth')],
  template: `
    <ng-container *transloco="let t; scope: 'o-auth'">
      <!-- #region AURORA:FORM-FIELDS-START -->
      <form class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="grantType"
          >
            {{ t('o-auth.client.GrantType') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.grantType">
            <hlm-select-trigger
              aria-required="true"
              buttonId="grantType"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('o-auth.client.GrantType.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="AUTHORIZATION_CODE">
                {{ t('o-auth.client.GrantType.AUTHORIZATION_CODE') }}
              </hlm-select-item>
              <hlm-select-item value="CLIENT_CREDENTIALS">
                {{ t('o-auth.client.GrantType.CLIENT_CREDENTIALS') }}
              </hlm-select-item>
              <hlm-select-item value="PASSWORD">
                {{ t('o-auth.client.GrantType.PASSWORD') }}
              </hlm-select-item>
              <hlm-select-item value="REFRESH_TOKEN">
                {{ t('o-auth.client.GrantType.REFRESH_TOKEN') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.grantType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="applicationIds"
          >
            {{ t('o-auth.client.ApplicationIds') }}
          </label>
          <au-multiple-search-select
            [inputId]="'applicationIds'"
            [formField]="signalForm.applicationIds"
            [options]="applicationOptions() | toOptions: '{name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.applicationIds().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="scopeOptions"
          >
            {{ t('o-auth.client.ScopeOptions') }}
          </label>
          <au-multiple-search-select
            [inputId]="'scopeOptions'"
            [formField]="signalForm.scopeOptions"
            [options]="scopeOptions()"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.scopeOptions().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-8">
          <label
            hlmLabel
            for="name"
          >
            {{ t('o-auth.client.Name') }}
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
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-4">
          <label
            class="flex items-center"
            hlmLabel
            for="isMaster"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isMaster"
              inputId="isMaster"
            />
            {{ t('o-auth.client.IsMaster') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="authUrl"
          >
            {{ t('o-auth.client.AuthUrl') }}
          </label>
          <input
            id="authUrl"
            [formField]="signalForm.authUrl"
            hlmInput
          />
          @for (error of signalForm.authUrl().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="redirect"
          >
            {{ t('o-auth.client.Redirect') }}
          </label>
          <input
            id="redirect"
            [formField]="signalForm.redirect"
            hlmInput
          />
          @for (error of signalForm.redirect().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="accessTokenLifetimeSeconds"
          >
            {{ t('o-auth.client.AccessTokenLifetimeSeconds') }}
          </label>
          <input
            id="accessTokenLifetimeSeconds"
            type="number"
            [formField]="signalForm.accessTokenLifetimeSeconds"
            step="1"
            hlmInput
          />
          @for (error of signalForm.accessTokenLifetimeSeconds().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="refreshTokenLifetimeSeconds"
          >
            {{ t('o-auth.client.RefreshTokenLifetimeSeconds') }}
          </label>
          <input
            id="refreshTokenLifetimeSeconds"
            type="number"
            [formField]="signalForm.refreshTokenLifetimeSeconds"
            step="1"
            hlmInput
          />
          @for (error of signalForm.refreshTokenLifetimeSeconds().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-4">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('o-auth.client.IsActive') }}
          </label>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class ClientFormComponent {
  // inputs
  readonly initial = input<OAuthClient | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<OAuthClient>();
  readonly cancel = output<void>();
  readonly applicationOptions = input<OAuthApplication[]>([]);
  readonly scopeOptions = input<Option[]>([]);

  // form
  protected readonly model = signal<{
    id: string | null;
    grantType: string | null;
    applicationIds: string[];
    scopeOptions: string[];
    name: string;
    isMaster: boolean;
    authUrl: string;
    redirect: string;
    accessTokenLifetimeSeconds: number | null;
    refreshTokenLifetimeSeconds: number | null;
    isActive: boolean;
  }>({
    id: null,
    grantType: null,
    applicationIds: [],
    scopeOptions: [],
    name: '',
    isMaster: false,
    authUrl: '',
    redirect: '',
    accessTokenLifetimeSeconds: null,
    refreshTokenLifetimeSeconds: null,
    isActive: false,
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.grantType);
    required(path.name);
    maxLength(path.name, 128);
    maxLength(path.authUrl, 2046);
    maxLength(path.redirect, 2046);
  });

  constructor() {
    // Edit mode: project the denormalized read shape into the form model. M2M
    // relations (`init.<plural>: T[]`) become the normalized `<singular>Ids:
    // string[]`; every other field maps straight across, coalescing null to the
    // control default. Signal Forms binds the controls — no manual change
    // detection bridge is needed.
    effect(() => {
      const init = this.initial();
      if (!init) return;
      this.model.set({
        id: init.id ?? null,
        grantType: init.grantType ?? null,
        applicationIds: (init.applications ?? []).flatMap((item) => (item?.id ? [item.id] : [])),
        scopeOptions: (init.scopeOptions ?? []).filter((id): id is string => id !== null),
        name: init.name ?? '',
        isMaster: init.isMaster ?? false,
        authUrl: init.authUrl ?? '',
        redirect: init.redirect ?? '',
        accessTokenLifetimeSeconds: init.accessTokenLifetimeSeconds ?? null,
        refreshTokenLifetimeSeconds: init.refreshTokenLifetimeSeconds ?? null,
        isActive: init.isActive ?? false,
      });
    });
  }

  submit(): void {
    // Signal Forms `submit()` marks every field touched (revealing errors) and
    // runs the action only when the form is valid.
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as OAuthClient);
    });
  }
}
