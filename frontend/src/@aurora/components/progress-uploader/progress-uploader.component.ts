import { Component, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCircleAlert, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { ProgressUploaderService, UPLOAD_STATUS } from './progress-uploader.service';

/**
 * Floating upload-progress panel. Dumb about entity/domain data — it only
 * renders the tracked `UploadItem[]` from `ProgressUploaderService`. The
 * `title` input carries a pre-translated string (mirrors `au-search-select`'s
 * `placeholder`/`emptyMessage` inputs) so this component stays i18n-free.
 *
 * Mount once per screen that performs uploads, e.g.:
 * ```html
 * <au-progress-uploader [title]="t('business-partner-portal.supplier-document.Uploading')" />
 * ```
 */
@Component({
  selector: 'au-progress-uploader',
  imports: [NgIcon, HlmButtonImports, HlmSpinnerImports],
  providers: [provideIcons({ lucideCheck, lucideCircleAlert, lucideX })],
  host: { class: 'contents' },
  template: `
    @if (uploader.visible() && uploader.uploads().length > 0) {
      <div class="bg-card fixed right-4 bottom-4 z-50 w-80 rounded-lg border shadow-lg">
        <div class="flex items-center justify-between px-4 pt-3 pb-2">
          <p class="text-sm font-semibold">{{ title() }} ({{ uploader.uploads().length }})</p>
          <button
            class="h-6 w-6 p-0.5"
            hlmBtn
            variant="ghost"
            (click)="uploader.hide()"
          >
            <ng-icon name="lucideX" />
          </button>
        </div>
        <div class="max-h-56 space-y-2 overflow-y-auto px-4 pb-3">
          @for (item of uploader.uploads(); track $index) {
            <div>
              <div class="flex items-center gap-2 text-sm">
                @switch (item.status) {
                  @case (STATUS.COMPLETED) {
                    <ng-icon
                      name="lucideCheck"
                      class="shrink-0 text-green-600"
                    />
                  }
                  @case (STATUS.ERROR) {
                    <ng-icon
                      name="lucideCircleAlert"
                      class="text-destructive shrink-0"
                    />
                  }
                  @default {
                    <hlm-spinner class="size-4 shrink-0" />
                  }
                }
                <span class="truncate">{{ item.fileName }}</span>
              </div>
              @if (item.error) {
                <p class="text-destructive pl-6 text-xs">{{ item.error }}</p>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class ProgressUploader {
  protected readonly uploader = inject(ProgressUploaderService);
  protected readonly STATUS = UPLOAD_STATUS;

  readonly title = input('Uploading');
}
