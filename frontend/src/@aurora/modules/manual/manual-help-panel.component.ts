import { Component, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import {
  provideTranslocoScope,
  TranslocoDirective,
  TranslocoPipe,
  TranslocoService,
} from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideSearch, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { filter, map, startWith } from 'rxjs';
import { ManualChapterContent, type ManualChapterLink } from './manual-chapter-content.component';
import { injectManualChapter } from './manual-chapter.resource';
import { ManualHelpService } from './manual-help.service';
import { ManualSearchService } from './manual-search.service';
import type { Tour } from './manual-tour';
import { TourRunnerService } from './manual-tour-runner.service';
import { ManualService } from './manual.service';

/**
 * Contextual help: the chapter requested through `ManualHelpService.openHelp` in a side sheet, over
 * the current screen (no navigation, so the screen keeps its state). Opened without a chapter (the
 * global help action), it shows only the search box, focused. A search box above the chapter
 * replaces it with the results until one is opened. When the screen has a guided tour
 * tours (`TourRunnerService.currentTours`), a dropdown lists them by title and replays the chosen
 * one. It is also where the tours of the screen on display are registered and started, since it is
 * the one manual piece mounted once in the layout. Mount it once in the layout.
 */
@Component({
  selector: 'au-manual-help-panel',
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    TranslocoPipe,
    NgIcon,
    HlmButtonImports,
    HlmDropdownMenuImports,
    HlmEmptyImports,
    HlmInputImports,
    HlmSheetImports,
    ManualChapterContent,
  ],
  providers: [
    provideTranslocoScope('manual'),
    provideIcons({ lucideChevronDown, lucideSearch, lucideX }),
  ],
  template: `
    <!-- autoFocus is read when the sheet opens: with no chapter, the search box takes the focus. The
         search form sits outside the scoped *transloco view (it only renders once the scope file
         arrives) so the input exists when the dialog applies the focus; it uses the pipe instead. -->
    <hlm-sheet
      [state]="help.isOpen() ? 'open' : 'closed'"
      [autoFocus]="help.chapterId() ? 'first-tabbable' : '[data-testid=manual-search-input]'"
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
            @if (tours.currentTours().length > 0) {
              <button
                data-testid="manual-replay-tour"
                type="button"
                class="self-start"
                [hlmDropdownMenuTrigger]="tourMenu"
                hlmBtn
                variant="outline"
                size="sm"
                align="start"
              >
                {{ t('manual.help.ReplayTour') }}
                <ng-icon name="lucideChevronDown" />
              </button>
              <ng-template #tourMenu>
                <hlm-dropdown-menu class="w-56">
                  @for (tour of tours.currentTours(); track tour.id) {
                    <button
                      data-testid="manual-replay-tour-item"
                      type="button"
                      hlmDropdownMenuItem
                      (click)="replayTour(tour)"
                    >
                      {{ tour.title }}
                    </button>
                  }
                </hlm-dropdown-menu>
              </ng-template>
            }
          </hlm-sheet-header>
        </ng-container>
        <form
          role="search"
          class="px-4"
          (submit)="submit($event)"
        >
          <!-- Same look as the list search (au-table-search), which searches as you type instead. -->
          <div class="relative w-full">
            <ng-icon
              name="lucideSearch"
              class="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2 text-sm"
            />
            <input
              #searchInput
              data-testid="manual-search-input"
              type="search"
              class="w-full pr-9 pl-9"
              [attr.aria-label]="'manual.search.Label' | transloco"
              [formControl]="query"
              [placeholder]="'manual.search.Placeholder' | transloco"
              hlmInput
            />
            @if (queryValue()) {
              <button
                type="button"
                class="bg-muted-foreground/30 text-foreground hover:bg-muted-foreground/50 absolute top-1/2 right-3 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-xs transition-colors"
                [attr.aria-label]="'ClearSearch' | transloco"
                (click)="clear(searchInput)"
              >
                <ng-icon name="lucideX" />
              </button>
            }
          </div>
        </form>
        <ng-container *transloco="let t; scope: 'manual'">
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
            } @else if (help.chapterId()) {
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
  protected readonly tours = inject(TourRunnerService);
  private readonly manual = inject(ManualService);
  private readonly router = inject(Router);
  /** Path of the screen on display, without query string or fragment (the manual's `route`). */
  private readonly screenRoute = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url),
      map((url) => url.split(/[?#]/)[0]),
    ),
    { requireSync: true },
  );
  protected readonly chapter = injectManualChapter(this.help.chapterId);
  protected readonly query = new FormControl('', { nonNullable: true });
  protected readonly queryValue = toSignal(this.query.valueChanges, { initialValue: '' });

  constructor() {
    // The search input is outside the scoped *transloco view, so its pipe labels would be empty on
    // the first open. Loading the scope now, and on each language change, has them ready by then.
    inject(TranslocoService).selectTranslation('manual').pipe(takeUntilDestroyed()).subscribe();

    // The tours of the screen on display: registered for the replay dropdown, and started on the
    // user's first visit. The index may arrive after the navigation, so this re-runs when it does.
    effect(() => {
      const tours = this.manual.toursForRoute(this.screenRoute());
      untracked(() => {
        this.tours.register(tours);
        // The driver highlights elements that must already be in the DOM.
        this.tours.startWhenRendered(tours);
      });
    });

    // Closing the panel by any path ends the search; one left without a click is reported.
    effect(() => {
      if (this.help.isOpen()) return;
      this.query.reset();
      this.search.reset();
    });
  }

  /** Closes the panel first: the tour highlights elements of the screen the sheet is covering. */
  protected replayTour(tour: Tour): void {
    this.help.close();
    this.tours.replay(tour);
  }

  protected clear(input: HTMLInputElement): void {
    this.query.setValue('');
    input.focus();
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
