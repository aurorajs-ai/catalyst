import { Component, computed, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { provideTranslocoScope, TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookOpen, lucideSearch, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { map } from 'rxjs';
import { listContainerClass } from '../../lib/list-container-class';
import { ManualChapterContent, type ManualChapterLink } from './manual-chapter-content.component';
import { injectManualChapter } from './manual-chapter.resource';
import { ManualSearchResults } from './manual-search-results.component';
import { ManualSearchService } from './manual-search.service';
import { injectSectionScroll } from './manual-section-scroll';
import { isIntroSection, type ManualSearchResult } from './manual.graphql';
import { ManualService } from './manual.service';

/**
 * `/manual`: side index, selected chapter and its table of contents. `/manual/:chapterId` selects
 * a chapter; without it the first chapter of the index opens. The chapter id is never checked
 * against the index: the backend decides, and a chapter it refuses renders the not-found state.
 */
@Component({
  selector: 'au-manual-page',
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    TranslocoPipe,
    NgIcon,
    RouterLink,
    HlmButtonImports,
    HlmInputImports,
    ManualChapterContent,
    ManualSearchResults,
  ],
  providers: [
    provideTranslocoScope('manual'),
    provideIcons({ lucideBookOpen, lucideSearch, lucideX }),
    // Per host: a search typed here never shows in the help panel.
    ManualSearchService,
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'manual'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideBookOpen"
              class="text-[1em]"
            />
            {{ t('manual.page.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">{{ t('manual.page.Subtitle') }}</p>
        </div>
      </div>

      <form
        role="search"
        class="mb-4 max-w-xl"
        (submit)="submit($event)"
      >
        <div class="relative w-full">
          <ng-icon
            name="lucideSearch"
            class="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2 text-sm"
          />
          <input
            #searchInput
            data-testid="manual-search-input"
            type="search"
            class="w-full pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
            [attr.aria-label]="t('manual.search.Label')"
            [formControl]="query"
            [placeholder]="t('manual.search.Placeholder')"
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

      <div class="grid gap-6 md:grid-cols-[16rem_minmax(0,1fr)]">
        <!-- The index scrolls on its own; the chapter keeps the document scroll, which the browser
             restores on back/forward and which scrollIntoView and #fragments address. -->
        <nav
          data-testid="manual-index"
          class="flex flex-col gap-1 md:sticky md:top-4 md:max-h-[calc(100svh-2rem)] md:self-start md:overflow-y-auto"
          [attr.aria-label]="t('manual.page.IndexLabel')"
        >
          @for (item of index(); track item.id) {
            <a
              class="h-auto min-h-9 justify-start py-2 text-start whitespace-normal"
              [attr.aria-current]="item.id === selectedId() ? 'page' : null"
              [class.bg-accent]="item.id === selectedId()"
              [routerLink]="['/manual', item.id]"
              hlmBtn
              variant="ghost"
            >
              {{ item.title }}
            </a>
          }
        </nav>

        <div class="min-w-0 space-y-4">
          @if (search.searching() || search.results()) {
            <au-manual-search-results
              [searching]="search.searching()"
              [results]="search.results()"
              (resultOpen)="openResult($event)"
            />
          } @else {
            @if (chapter.value(); as current) {
              <h2
                data-testid="manual-chapter-title"
                class="text-xl font-semibold tracking-tight"
              >
                {{ current.title }}
              </h2>
              @if (tocSections().length > 0) {
                <nav
                  aria-labelledby="manual-toc-label"
                  class="bg-muted/40 w-fit min-w-64 rounded-lg border p-4"
                >
                  <p
                    id="manual-toc-label"
                    class="text-muted-foreground mb-2 text-xs font-medium tracking-wide uppercase"
                  >
                    {{ t('manual.page.TocLabel') }}
                  </p>
                  <ol
                    data-testid="manual-toc"
                    class="flex flex-col gap-0.5 border-l"
                  >
                    @for (section of tocSections(); track section.id) {
                      <li>
                        <a
                          class="text-muted-foreground hover:text-foreground hover:border-primary -ml-px block border-l-2 border-transparent py-1 pl-3 text-sm transition-colors"
                          [attr.href]="'#' + section.id"
                          (click)="scrollTo(section.id, $event)"
                        >
                          {{ section.title }}
                        </a>
                      </li>
                    }
                  </ol>
                </nav>
              }
            }
            <au-manual-chapter-content
              [chapter]="chapter.value()"
              [loading]="!indexLoaded() || chapter.isLoading()"
              (chapterLink)="openLink($event)"
            />
          }
        </div>
      </div>
    </div>
  `,
})
export default class ManualPage {
  private readonly manual = inject(ManualService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly search = inject(ManualSearchService);

  protected readonly containerClass = listContainerClass('standalone');
  protected readonly index = this.manual.index;
  protected readonly indexLoaded = this.manual.indexLoaded;

  private readonly paramId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('chapterId'))),
    { initialValue: this.route.snapshot.paramMap.get('chapterId') },
  );

  protected readonly selectedId = computed(() => this.paramId() ?? this.index()[0]?.id ?? null);
  protected readonly chapter = injectManualChapter(this.selectedId);
  protected readonly query = new FormControl('', { nonNullable: true });
  protected readonly queryValue = toSignal(this.query.valueChanges, { initialValue: '' });
  protected readonly tocSections = computed(() => {
    const current = this.chapter.value();
    return current?.sections.filter((section) => !isIntroSection(current, section)) ?? [];
  });

  /** Scrolls to the section of a followed link once ITS chapter is the rendered one. */
  private readonly sectionScroll = injectSectionScroll(() =>
    this.selectedId() === this.chapter.value()?.id ? this.selectedId() : null,
  );

  constructor() {
    // An emptied box (the clear button or the keyboard) hides the results; the chapter under them
    // was never replaced, so it shows again.
    effect(() => {
      if (this.queryValue() === '') untracked(() => this.search.reset());
    });
  }

  protected clear(input: HTMLInputElement): void {
    this.query.setValue('');
    input.focus();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.search.search(this.query.value);
  }

  /** A result is a navigation: the address carries its section, so back and forward return to it. */
  protected openResult(result: ManualSearchResult): void {
    const location = this.search.open(result);
    this.sectionScroll.scrollTo(location);
    void this.router.navigate(['/manual', location.chapterId], {
      fragment: location.sectionId ?? undefined,
    });
  }

  protected openLink(link: ManualChapterLink): void {
    this.sectionScroll.scrollTo(link);
    void this.router.navigate(['/manual', link.chapterId]);
  }

  protected scrollTo(sectionId: string, event: Event): void {
    event.preventDefault();
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }
}
