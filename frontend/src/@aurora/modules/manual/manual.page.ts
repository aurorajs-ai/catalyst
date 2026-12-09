import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookOpen } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { map } from 'rxjs';
import { listContainerClass } from '../../lib/list-container-class';
import { ManualChapterContent, type ManualChapterLink } from './manual-chapter-content.component';
import { injectManualChapter } from './manual-chapter.resource';
import type { ManualLocation } from './manual-help.service';
import { ManualSearchBox } from './manual-search-box.component';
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
    TranslocoDirective,
    NgIcon,
    RouterLink,
    HlmButtonImports,
    ManualChapterContent,
    ManualSearchBox,
    ManualSearchResults,
  ],
  providers: [
    provideTranslocoScope('manual'),
    provideIcons({ lucideBookOpen }),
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

      <au-manual-search-box class="mb-4 block max-w-xl" />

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

        <div
          #chapterColumn
          class="min-w-0 space-y-4"
        >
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
  protected readonly tocSections = computed(() => {
    const current = this.chapter.value();
    return current?.sections.filter((section) => !isIntroSection(current, section)) ?? [];
  });

  /** Scrolls to the section of a followed link once ITS chapter is the rendered one. */
  private readonly chapterColumn = viewChild<ElementRef<HTMLElement>>('chapterColumn');
  private readonly searchBox = viewChild(ManualSearchBox);
  private readonly fragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });
  private readonly sectionScroll = injectSectionScroll(
    () => (this.selectedId() === this.chapter.value()?.id ? this.selectedId() : null),
    () => this.chapterColumn()?.nativeElement ?? null,
  );

  constructor() {
    // The address drives the section scroll, so a reload, a back or a forward to
    // `/manual/<id>#<section>` lands on the section once its chapter has rendered.
    effect(() => {
      const chapterId = this.selectedId();
      if (chapterId) this.sectionScroll.scrollTo({ chapterId, sectionId: this.fragment() });
    });

    // Another chapter (an index entry, back, forward) must show, not stay under old results.
    effect(() => {
      this.selectedId();
      untracked(() => {
        this.searchBox()?.reset();
        this.search.reset();
      });
    });
  }

  /** A result is a navigation: the address carries its section, so back and forward return to it. */
  protected openResult(result: ManualSearchResult): void {
    this.go(this.search.open(result));
  }

  protected openLink(link: ManualChapterLink): void {
    this.go(link);
  }

  /**
   * The router ignores a navigation to the current address, so a target equal to it (a stale
   * fragment after a table-of-contents jump) never reaches the route effect: scroll that one here.
   */
  private go(location: ManualLocation): void {
    const current =
      location.chapterId === this.selectedId() && (location.sectionId ?? null) === this.fragment();
    if (current) this.sectionScroll.scrollTo(location);
    void this.router.navigate(['/manual', location.chapterId], {
      fragment: location.sectionId ?? undefined,
    });
  }

  protected scrollTo(sectionId: string, event: Event): void {
    event.preventDefault();
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }
}
