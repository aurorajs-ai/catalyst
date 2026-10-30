/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ManualHelpService, ManualService, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBraces, lucideCircleHelp } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { type ToolsKeyValue } from '@src/src/app/aurora.types';
import { KEY_VALUE_DETAIL_CONFIG } from '../data-access/key-value.detail-config';
import { KEY_VALUE_LIST_CONFIG } from '../data-access/key-value.list-config';
import { KeyValueFormComponent } from './key-value-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmTooltipImports,
    HlmCardImports,
    HlmSpinnerImports,
    KeyValueFormComponent,
  ],
  providers: [provideIcons({ lucideBraces, lucideCircleHelp }), provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="tools.key-value.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideBraces"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('tools.key-value.KeyValue') }}
          </h1>
          <div class="flex shrink-0 items-center gap-2">
            @if (helpChapterId(); as helpId) {
              <button
                type="button"
                [attr.aria-label]="t('Help')"
                [hlmTooltip]="t('Help')"
                hlmBtn
                data-tour="tools.key-value.help"
                variant="ghost"
                size="icon-sm"
                position="bottom"
                (click)="manualHelp.openHelp(helpId)"
              >
                <ng-icon name="lucideCircleHelp" />
              </button>
            }
          </div>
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
          <button
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            data-tour="tools.key-value.save"
            hlmBtn
            size="sm"
            form="key-value-form"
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
            <h3 hlmCardTitle>{{ t('tools.key-value.KeyValueDetails') }}</h3>
            <p hlmCardDescription>{{ t('tools.key-value.KeyValueDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-key-value-form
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
export default class KeyValueDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly manual = inject(ManualService);
  protected readonly manualHelp = inject(ManualHelpService);
  protected readonly helpChapterId = computed(() =>
    this.manual.chapterForRoute('/tools/key-value'),
  );

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<ToolsKeyValue>({
    listConfig: KEY_VALUE_LIST_CONFIG,
    detailConfig: KEY_VALUE_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.KeyValues', link: '/tools/key-value' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as ToolsKeyValue | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: ToolsKeyValue): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/tools/key-value']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/tools/key-value']);
  }
}
