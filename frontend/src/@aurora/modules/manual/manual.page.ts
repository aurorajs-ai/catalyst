import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  signal,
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
import { isIntroSection } from './manual.graphql';
import { ManualService } from './manual.service';

/**
 * `/manual`: side index, selected chapter and its table of contents. `/manual/:chapterId` selects
 * a chapter; without it the first chapter of the index opens. The chapter id is never checked
 * against the index: the backend decides, and a chapter it refuses renders the not-found state.
 */
@Component({
  selector: 'au-manual-page',
  imports: [TranslocoDirective, NgIcon, RouterLink, HlmButtonImports, ManualChapterContent],
  providers: [provideTranslocoScope('manual'), provideIcons({ lucideBookOpen })],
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

      <div class="grid gap-6 md:grid-cols-[16rem_minmax(0,1fr)]">
        <nav
          data-testid="manual-index"
          class="flex flex-col gap-1"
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
        </div>
      </div>
    </div>
  `,
})
export default class ManualPage {
  private readonly manual = inject(ManualService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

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

  /**
   * Section of a followed link, scrolled to once ITS chapter has rendered. The chapter id travels
   * with it because the router navigation is async: until it lands, the rendered chapter is still
   * the previous one and the target section does not exist yet.
   */
  private readonly pendingSection = signal<{ chapterId: string; sectionId: string } | null>(null);

  constructor() {
    effect(() => {
      const pending = this.pendingSection();
      if (
        !pending ||
        this.selectedId() !== pending.chapterId ||
        this.chapter.value()?.id !== pending.chapterId
      ) {
        return;
      }
      afterNextRender(
        () => {
          document.getElementById(pending.sectionId)?.scrollIntoView({ behavior: 'smooth' });
          this.pendingSection.set(null);
        },
        { injector: this.injector },
      );
    });
  }

  protected openLink(link: ManualChapterLink): void {
    this.pendingSection.set(
      link.sectionId ? { chapterId: link.chapterId, sectionId: link.sectionId } : null,
    );
    void this.router.navigate(['/manual', link.chapterId]);
  }

  protected scrollTo(sectionId: string, event: Event): void {
    event.preventDefault();
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }
}
