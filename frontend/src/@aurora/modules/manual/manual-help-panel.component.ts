import { Component, effect, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { ManualChapterContent, type ManualChapterLink } from './manual-chapter-content.component';
import { injectManualChapter } from './manual-chapter.resource';
import { ManualHelpService } from './manual-help.service';
import { ManualSearchService } from './manual-search.service';

/**
 * Contextual help: the chapter requested through `ManualHelpService.openHelp` in a side sheet, over
 * the current screen (no navigation, so the screen keeps its state). A search box above the chapter
 * replaces it with the results until one is opened. Mount it once in the layout.
 */
@Component({
  selector: 'au-manual-help-panel',
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    NgIcon,
    HlmEmptyImports,
    HlmInputGroupImports,
    HlmSheetImports,
    ManualChapterContent,
  ],
  providers: [provideTranslocoScope('manual'), provideIcons({ lucideSearch })],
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
          <form
            role="search"
            class="px-4"
            (submit)="submit($event)"
          >
            <hlm-input-group>
              <input
                data-testid="manual-search-input"
                type="search"
                [attr.aria-label]="t('manual.search.Label')"
                [formControl]="query"
                [placeholder]="t('manual.search.Placeholder')"
                hlmInputGroupInput
              />
              <hlm-input-group-addon align="inline-end">
                <button
                  type="submit"
                  [attr.aria-label]="t('manual.search.Submit')"
                  hlmInputGroupButton
                  size="icon-xs"
                >
                  <ng-icon name="lucideSearch" />
                </button>
              </hlm-input-group-addon>
            </hlm-input-group>
          </form>
          <div class="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            @if (search.searching()) {
              <p
                role="status"
                class="text-muted-foreground text-sm"
              >
                {{ t('manual.search.Searching') }}
              </p>
            } @else if (search.results(); as results) {
              @if (results.length === 0) {
                <hlm-empty data-testid="manual-search-empty">
                  <hlm-empty-header>
                    <h3 hlmEmptyTitle>{{ t('manual.search.EmptyTitle') }}</h3>
                    <p hlmEmptyDescription>{{ t('manual.search.EmptyDescription') }}</p>
                  </hlm-empty-header>
                </hlm-empty>
              } @else {
                <ul class="flex flex-col gap-2">
                  @for (result of results; track result.id) {
                    <li>
                      <button
                        data-testid="manual-search-result"
                        type="button"
                        class="hover:bg-accent focus-visible:ring-ring flex w-full flex-col gap-1 rounded-md border p-3 text-start outline-none focus-visible:ring-2"
                        (click)="search.open(result)"
                      >
                        <span class="text-sm font-medium">{{ result.title }}</span>
                        <span class="text-muted-foreground text-sm">{{ result.excerpt }}</span>
                      </button>
                    </li>
                  }
                </ul>
              }
            } @else {
              <au-manual-chapter-content
                [chapter]="chapter.value()"
                [loading]="chapter.isLoading()"
                (chapterLink)="open($event)"
              />
            }
          </div>
        </ng-container>
      </hlm-sheet-content>
    </hlm-sheet>
  `,
})
export class ManualHelpPanel {
  protected readonly help = inject(ManualHelpService);
  protected readonly search = inject(ManualSearchService);
  protected readonly chapter = injectManualChapter(this.help.chapterId);
  protected readonly query = new FormControl('', { nonNullable: true });

  constructor() {
    // Closing the panel by any path ends the search; one left without a click is reported.
    effect(() => {
      if (this.help.chapterId() !== null) return;
      this.query.reset();
      this.search.reset();
    });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.search.search(this.query.value);
  }

  /** An internal link opens its chapter in this same panel; the section is not scrolled to. */
  protected open(link: ManualChapterLink): void {
    this.help.openHelp(link.chapterId);
  }
}
