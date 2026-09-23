/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-parent.aurora.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LangService, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePuzzle } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type FixtureCustomFieldParent } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
import { lastValueFrom } from 'rxjs';
import { CustomFieldChildListComponent } from '../../custom-field-child/features';
import { CUSTOM_FIELD_PARENT_DETAIL_CONFIG } from '../data-access/custom-field-parent.detail-config';
import { CUSTOM_FIELD_PARENT_LIST_CONFIG } from '../data-access/custom-field-parent.list-config';
import { CustomFieldParentFormComponent } from './custom-field-parent-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    CustomFieldParentFormComponent,
    CustomFieldChildListComponent,
    HlmAlertDialogImports,
  ],
  providers: [provideIcons({ lucidePuzzle }), provideTranslocoScope('fixture')],
  template: `
    <ng-container *transloco="let t; scope: 'fixture'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucidePuzzle"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('fixture.custom-field-parent.CustomFieldParent') }}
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
              form.disableNotI18nFields()
                ? form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
                : form.signalForm().invalid() ||
                  !form.customFieldsValid() ||
                  (!form.signalForm().dirty() && !form.customFieldsDirty()) ||
                  shell.loading()
            "
            hlmBtn
            size="sm"
            form="custom-field-parent-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-lg"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('fixture.custom-field-parent.CustomFieldParentDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('fixture.custom-field-parent.CustomFieldParentDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-custom-field-parent-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [disableNotI18nFields]="disableNotI18nFields()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>

        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('fixture.custom-field-child.Title') }}</h3>
            </div>
            <div hlmCardContent>
              <au-custom-field-child-list
                [parentFilter]="{ field: 'parentId', value: parentId() ?? '' }"
                mode="embed"
                surface="card"
              />
            </div>
          </section>
        }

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
export default class CustomFieldParentDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));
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

  // widgets
  private readonly deleteTranslationDialog = viewChild(HlmAlertDialog);

  // human-readable name of the translation being deleted (falls back to the
  // iso6392 code if the language is not in the catalog panel).
  private readonly langService = inject(LangService);
  protected readonly deleteTranslationLangName = computed<string>(() => {
    const langId = this.translationLangIso6392();
    return this.langService.panel().find((lang) => lang.iso6392 === langId)?.name ?? langId ?? '';
  });

  readonly shell = useAggregateShell<FixtureCustomFieldParent>({
    listConfig: CUSTOM_FIELD_PARENT_LIST_CONFIG,
    detailConfig: CUSTOM_FIELD_PARENT_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.CustomFieldParents', link: '/fixture/custom-field-parent' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as FixtureCustomFieldParent | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
    if (this.mode() === 'new' && this.translationLangIso6392() !== null) {
      const guide = this.route.snapshot.data['init'] as FixtureCustomFieldParent | null | undefined;
      if (guide) {
        this.shell.setInitial(guide);
      }
    }
  }

  async onSave(value: FixtureCustomFieldParent): Promise<void> {
    try {
      /* the create/update services resolve the write locale SOLELY from the
         Content-Language header: base row -> environment.lang.base, translation
         (new/edit /:id/:langId) -> the target langId from the route */
      const contentLanguage = this.translationLangIso6392() ?? environment.lang.base;
      await this.shell.save(value, this.mode(), { 'Content-Language': contentLanguage });
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/fixture/custom-field-parent']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/fixture/custom-field-parent']);
  }

  onDeleteTranslation(): void {
    this.deleteTranslationDialog()?.open();
  }

  async onConfirmDeleteTranslation(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    const langId = this.translationLangIso6392();
    if (!id || !langId) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(id, { 'Content-Language': langId }));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/fixture/custom-field-parent']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }
}
