import { Component, inject } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { ManualChapterContent, type ManualChapterLink } from './manual-chapter-content.component';
import { injectManualChapter } from './manual-chapter.resource';
import { ManualHelpService } from './manual-help.service';

/**
 * Contextual help: the chapter requested through `ManualHelpService.openHelp` in a side sheet, over
 * the current screen (no navigation, so the screen keeps its state). Mount it once in the layout.
 */
@Component({
  selector: 'au-manual-help-panel',
  imports: [TranslocoDirective, HlmSheetImports, ManualChapterContent],
  providers: [provideTranslocoScope('manual')],
  template: `
    <hlm-sheet
      [state]="help.chapterId() ? 'open' : 'closed'"
      side="right"
      (closed)="help.close()"
    >
      <hlm-sheet-content
        *hlmSheetPortal="let ctx"
        data-testid="manual-help-panel"
        class="flex w-full flex-col sm:max-w-xl"
      >
        <ng-container *transloco="let t; scope: 'manual'">
          <hlm-sheet-header>
            <h2 hlmSheetTitle>{{ chapter.value()?.title ?? t('manual.help.Title') }}</h2>
            <p hlmSheetDescription>{{ t('manual.help.Description') }}</p>
          </hlm-sheet-header>
          <div class="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            <au-manual-chapter-content
              [chapter]="chapter.value()"
              [loading]="chapter.isLoading()"
              (chapterLink)="open($event)"
            />
          </div>
        </ng-container>
      </hlm-sheet-content>
    </hlm-sheet>
  `,
})
export class ManualHelpPanel {
  protected readonly help = inject(ManualHelpService);
  protected readonly chapter = injectManualChapter(this.help.chapterId);

  /** An internal link opens its chapter in this same panel; the section is not scrolled to. */
  protected open(link: ManualChapterLink): void {
    this.help.openHelp(link.chapterId);
  }
}
