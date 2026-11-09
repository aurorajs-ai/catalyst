/**
 * @aurora-catalyst-generated
 * @source cliter/tools/file-storage.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFolderOutput, lucidePlugZap } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type ToolsFileStorage } from '@src/src/app/aurora.types';
import { FILE_STORAGE_DETAIL_CONFIG } from '../data-access/file-storage.detail-config';
import { FILE_STORAGE_LIST_CONFIG } from '../data-access/file-storage.list-config';
import { FileStorageFormComponent } from './file-storage-form.component';
import { useFileStorageConnectionTest } from './use-file-storage-connection-test';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    FileStorageFormComponent,
  ],
  providers: [provideIcons({ lucideFolderOutput, lucidePlugZap }), provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="tools.file-storage.header"
        >
          <div>
            <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <ng-icon
                name="lucideFolderOutput"
                class="text-[1em]"
              />
              {{ mode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('tools.file-storage.FileStorage') }}
            </h1>
            <p class="text-muted-foreground mt-1 text-sm">{{ t('tools.file-storage.Subtitle') }}</p>
          </div>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <!-- #region customizations -->
          <!-- The test reads the PERSISTED secret, so unsaved changes would be ignored: save first. -->
          @if (mode() === 'edit') {
            <button
              type="button"
              [disabled]="form.signalForm().dirty() || connectionTest.testing()"
              data-action="test-connection"
              hlmBtn
              variant="outline"
              size="sm"
              (click)="onTestConnection()"
            >
              <ng-icon
                name="lucidePlugZap"
                class="text-[1em]"
              />
              {{ t('tools.file-storage.TestConnection') }}
            </button>
          }
          <!-- #endregion customizations -->
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onCancel()"
          >
            {{ t('Cancel') }}
          </button>
          <button
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            data-tour="tools.file-storage.save"
            hlmBtn
            size="sm"
            form="file-storage-form"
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
            <h3 hlmCardTitle>{{ t('tools.file-storage.FileStorageDetails') }}</h3>
            <p hlmCardDescription>{{ t('tools.file-storage.FileStorageDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-file-storage-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class FileStorageDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<ToolsFileStorage>({
    listConfig: FILE_STORAGE_LIST_CONFIG,
    detailConfig: FILE_STORAGE_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.FileStorages', link: '/tools/file-storage' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  // #region customizations
  // After the test the record is re-read, so the form shows the status the test moved. The button
  // is disabled while the form is dirty, so no unsaved edit is overwritten.
  protected readonly connectionTest = useFileStorageConnectionTest({
    onTested: (id) => this.shell.fetchForEdit(id).then(() => undefined),
  });
  // #endregion customizations

  constructor() {
    const item = this.route.snapshot.data['item'] as ToolsFileStorage | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: ToolsFileStorage): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/tools/file-storage']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  // #region customizations
  protected onTestConnection(): void {
    const id = this.shell.initial()?.id;
    if (id) void this.connectionTest.test(id);
  }
  // #endregion customizations

  onCancel(): void {
    this.router.navigate(['/tools/file-storage']);
  }
}
