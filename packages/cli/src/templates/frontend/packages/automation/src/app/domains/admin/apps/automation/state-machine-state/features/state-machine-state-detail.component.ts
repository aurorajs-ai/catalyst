/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LangService, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleDot } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type AutomationStateMachineState } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
import { STATE_MACHINE_STATE_DETAIL_CONFIG } from '../data-access/state-machine-state.detail-config';
import { STATE_MACHINE_STATE_LIST_CONFIG } from '../data-access/state-machine-state.list-config';
import { StateMachineStateFormComponent } from './state-machine-state-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    StateMachineStateFormComponent,
    HlmAlertDialogImports,
  ],
  providers: [provideIcons({ lucideCircleDot }), provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="automation.state-machine-state.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideCircleDot"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('automation.state-machine-state.StateMachineState') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onCancel()"
          >
            {{ t('Cancel') }}
          </button>
          @if (mode() === 'edit' && disableNotI18nFields()) {
            <button
              hlmBtn
              variant="destructive"
              size="sm"
              (click)="onDeleteTranslation()"
            >
              {{ t('DeleteTranslation') }}
            </button>
          }
          <button
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            data-tour="automation.state-machine-state.save"
            hlmBtn
            size="sm"
            form="state-machine-state-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-3xl"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('automation.state-machine-state.StateMachineStateDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('automation.state-machine-state.StateMachineStateDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-state-machine-state-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [disableNotI18nFields]="disableNotI18nFields()"
              [editLang]="editLang()"
              [transportMode]="effectiveMode()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>

        <!-- Delete translation confirmation dialog -->
        <hlm-alert-dialog>
          <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
            <hlm-alert-dialog-header>
              <h2 hlmAlertDialogTitle>{{ t('DeleteTranslation') }}</h2>
              <p hlmAlertDialogDescription>
                {{ t('DeleteConfirmation', { name: deleteTranslationLangName() }) }}
              </p>
            </hlm-alert-dialog-header>
            <hlm-alert-dialog-footer>
              <button
                hlmAlertDialogCancel
                (click)="ctx.close()"
              >
                {{ t('Cancel') }}
              </button>
              <button
                hlmAlertDialogAction
                (click)="onConfirmDeleteTranslation(); ctx.close()"
              >
                {{ t('DeleteTranslation') }}
              </button>
            </hlm-alert-dialog-footer>
          </hlm-alert-dialog-content>
        </hlm-alert-dialog>
      </div>
    </ng-container>
  `,
})
export default class StateMachineStateDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  // D2/D3: `:langId` is present on BOTH `new/:id/:langId` and `edit/:id/:langId`
  // (see code-writer.ts's route emission) — reading it directly off the route
  // works for either mode, independent of which resolver populated route data.
  readonly translationLangIso6392 = signal<string | null>(
    this.route.snapshot.paramMap.get('langId'),
  );
  // true while editing a translation whose language is NOT the base one —
  // false for the base row (no langId) and false when the langId IS the base
  // language (design.md D3).
  protected readonly disableNotI18nFields = computed<boolean>(() => {
    const lang = this.translationLangIso6392();
    return lang !== null && lang !== environment.lang.base;
  });
  // Embedded has no Content-Language-driven server locale resolution, so the
  // form always needs an explicit locale to edit — the target translation
  // when editing one, the base language for the base row.
  protected readonly editLang = computed<string>(
    () => this.translationLangIso6392() ?? environment.lang.base,
  );
  // The mode this save actually travels as, forwarded to the form's
  // `transportMode` input (see __module_name__-form.component.ts.eta) —
  // distinct from `mode()`, which stays the route/presentation mode read by
  // the header/breadcrumb/verb. Creating the FIRST translation of an
  // EXISTING row (`new/:id/:langId`) sends an UPDATE: the row already
  // exists, only a translation is being added, so the transport diverges
  // from the route even though the user-facing action is still "create".
  protected readonly effectiveMode = computed<'new' | 'edit'>(() =>
    this.mode() === 'new' && this.translationLangIso6392() !== null ? 'edit' : this.mode(),
  );

  // widgets
  private readonly deleteTranslationDialog = viewChild(HlmAlertDialog);

  // human-readable name of the translation being deleted (falls back to the
  // iso6392 code if the language is not in the catalog panel).
  private readonly langService = inject(LangService);
  protected readonly deleteTranslationLangName = computed<string>(() => {
    const langId = this.translationLangIso6392();
    return this.langService.panel().find((lang) => lang.iso6392 === langId)?.name ?? langId ?? '';
  });

  readonly shell = useAggregateShell<AutomationStateMachineState>({
    listConfig: STATE_MACHINE_STATE_LIST_CONFIG,
    detailConfig: STATE_MACHINE_STATE_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.StateMachineStates', link: '/automation/state-machine-state' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as AutomationStateMachineState | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
    if (this.mode() === 'new' && this.translationLangIso6392() !== null) {
      const guide = this.route.snapshot.data['init'] as
        AutomationStateMachineState | null | undefined;
      if (guide) {
        this.shell.setInitial(guide);
      }
    }
  }

  async onSave(value: AutomationStateMachineState): Promise<void> {
    try {
      /* embedded stores the full per-locale map on the row and the backend
         ignores Content-Language for embedded writes, so no header is sent.
         Creating the translation of an EXISTING row (new/:id/:langId) must
         UPDATE that row: the base row already exists, so a create would
         collide on the id. */
      await this.shell.save(value, this.effectiveMode());
      // verb keys off the USER's action (mode()), not the transport
      // (effectiveMode()) — creating the FIRST translation of an existing
      // row is still a create from the user's perspective, even though it
      // goes over the wire as an update.
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/automation/state-machine-state']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/automation/state-machine-state']);
  }

  onDeleteTranslation(): void {
    this.deleteTranslationDialog()?.open();
  }

  async onConfirmDeleteTranslation(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    const langId = this.translationLangIso6392();
    if (!id || !langId) return;

    try {
      // embedded has no companion row: prune the langId key from every
      // isI18n field's map and persist via UPDATE — the backend's atomic
      // includeMap recompute path derives searchText/translatedLocales from
      // the pruned map (never deleteById, which would remove the WHOLE row).
      const nameI18n = { ...((this.shell.initial()?.nameI18n ?? {}) as Record<string, string>) };
      delete nameI18n[langId];
      await this.shell.save({ id, nameI18n } as unknown as AutomationStateMachineState, 'edit');
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/automation/state-machine-state']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }
}
