import { createGlobalPositionStrategy } from '@angular/cdk/overlay';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { GuidedActionRunner, type GuidedAction } from '@aurora/modules/guided-action';
import { ManualHelpService, manualSearchQuery, ManualService } from '@aurora/modules/manual';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon } from '@ng-icons/core';
import { BrnCommand } from '@spartan-ng/brain/command';
import type { BrnDialogState } from '@spartan-ng/brain/dialog';
import { HlmCommandImports } from '@spartan-ng/helm/command';
import { Apollo } from 'apollo-angular';
import { catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { CommandPaletteAssistant } from './command-palette-assistant';
import { matchesAllWords } from './command-palette-matcher';
import { CommandPaletteNavigation } from './command-palette-navigation';
import { isMacPlatform } from './command-palette-platform';
import { CommandPaletteService } from './command-palette.service';

type GroupId = 'onThisScreen' | 'actions' | 'goTo' | 'manual' | 'assistant';

interface PaletteRow {
  id: string;
  label: string;
  context?: string;
  /** Second line of a two-line row (manual results). */
  excerpt?: string;
  icon?: string;
  /** Closes the palette first, then acts. */
  choose(): void;
}

interface PaletteGroup {
  id: GroupId;
  rows: PaletteRow[];
  /** One line of links under the rows; each `label` is a translation key of the palette scope. */
  footer?: PaletteRow[];
}

const MANUAL_SEARCH_DEBOUNCE_MS = 200;
/** Manual results shown before "Show more". */
const MANUAL_COLLAPSED_LIMIT = 3;

/**
 * The command palette: one box to run a guided action, open a screen, read a manual section or
 * ask the assistant. The four groups are a closed set composed here (design D2), so a new group is
 * a change to this component, not a registration.
 *
 * @rule BR-TOOLS-ASSISTANT-USAGE-004 — an action only navigates and opens the creation form
 *   through `GuidedActionRunner`, with no prefill; the palette starts no tour and saves nothing.
 */
@Component({
  selector: 'au-command-palette',
  imports: [TranslocoDirective, NgIcon, HlmCommandImports],
  providers: [provideTranslocoScope('command-palette')],
  host: { '(document:keydown)': 'onKeydown($event)' },
  template: `
    <ng-container *transloco="let t; scope: 'command-palette'">
      <hlm-command-dialog
        [state]="palette.isOpen() ? 'open' : 'closed'"
        [title]="t('command-palette.Title')"
        [description]="t('command-palette.Description')"
        [positionStrategy]="topAnchored"
        dialogContentClass="w-[min(92vw,36rem)]"
        (stateChange)="onStateChange($event)"
      >
        <hlm-command
          [(search)]="text"
          [filter]="acceptAll"
        >
          <hlm-command-input [placeholder]="t('command-palette.Placeholder')" />
          <hlm-command-list>
            @for (group of groups(); track group.id) {
              <hlm-command-group>
                @if (group.id !== 'assistant') {
                  <hlm-command-group-label>
                    {{ t('command-palette.Groups.' + groupKeys[group.id]) }}
                  </hlm-command-group-label>
                }
                @for (row of group.rows; track row.id) {
                  <button
                    [value]="row.id"
                    [class]="
                      row.excerpt !== undefined
                        ? 'mb-1 h-auto flex-col items-stretch gap-0 rounded-md! border px-2.75 py-1.75 text-start last:mb-0'
                        : ''
                    "
                    hlmCommandItem
                    (selected)="row.choose()"
                  >
                    @if (row.excerpt !== undefined) {
                      <span
                        data-testid="command-palette-manual-title"
                        class="truncate text-sm font-medium"
                      >
                        {{ row.label }}
                      </span>
                      <span
                        data-testid="command-palette-manual-excerpt"
                        class="text-muted-foreground truncate text-sm"
                      >
                        {{ row.excerpt }}
                      </span>
                    } @else {
                      @if (row.icon) {
                        <ng-icon [name]="row.icon" />
                      }
                      <span
                        class="truncate"
                        [class]="row.context ? 'max-w-[65%] shrink-0' : ''"
                      >
                        @if (group.id === 'assistant') {
                          {{ t('command-palette.AskAssistant', { text: row.label }) }}
                        } @else {
                          {{ row.label }}
                        }
                      </span>
                      @if (row.context) {
                        <span class="text-muted-foreground ms-auto min-w-0 truncate text-xs">
                          {{ row.context }}
                        </span>
                      }
                    }
                  </button>
                }
                @if (group.footer) {
                  <div class="flex items-center justify-between gap-2">
                    @for (row of group.footer; track row.id) {
                      <button
                        class="text-muted-foreground w-auto only:ms-auto"
                        [value]="row.id"
                        hlmCommandItem
                        (selected)="row.choose()"
                      >
                        {{ t('command-palette.' + row.label) }}
                      </button>
                    }
                  </div>
                }
              </hlm-command-group>
            }
            @if (trimmed() && groups().length === 0) {
              <p class="text-muted-foreground py-6 text-center text-sm">
                {{ t('command-palette.Empty') }}
              </p>
            }
          </hlm-command-list>
        </hlm-command>
      </hlm-command-dialog>
    </ng-container>
  `,
})
export class CommandPalette {
  protected readonly palette = inject(CommandPaletteService);
  private readonly navigation = inject(CommandPaletteNavigation);
  private readonly assistant = inject(CommandPaletteAssistant, { optional: true });
  private readonly manual = inject(ManualService);
  private readonly manualHelp = inject(ManualHelpService);
  private readonly runner = inject(GuidedActionRunner);
  private readonly router = inject(Router);
  private readonly apollo = inject(Apollo);
  private readonly transloco = inject(TranslocoService);
  private readonly injector = inject(Injector);
  private readonly command = viewChild(BrnCommand);

  /**
   * The list grows and shrinks while the user types; a vertically centred dialog would move its
   * top edge with every result change, so the palette is anchored to a fixed top offset instead.
   */
  protected readonly topAnchored = createGlobalPositionStrategy(this.injector)
    .centerHorizontally()
    .top('15vh');

  protected readonly groupKeys: Record<Exclude<GroupId, 'assistant'>, string> = {
    onThisScreen: 'OnThisScreen',
    actions: 'Actions',
    goTo: 'GoTo',
    manual: 'Manual',
  };

  /** Matching is ours (design D3), so the brain command must not hide rows by its own filter. */
  protected readonly acceptAll = () => true;

  /** Empty every time the palette opens. */
  protected readonly text = linkedSignal({ source: this.palette.isOpen, computation: () => '' });
  protected readonly trimmed = computed(() => this.text().trim());

  /**
   * The address is read once per opening (design D9): the dialog is modal, so the route behind
   * it cannot change while it is open.
   */
  private readonly screenUrl = linkedSignal({
    source: this.palette.isOpen,
    computation: (isOpen) => (isOpen ? this.router.url : ''),
  });

  /**
   * Manual search while the user types: no `route`, and `isFailureLogged: false`, because a
   * partial text is not a failed search (spec `user-manual-search`). A failed request shows no
   * group: the global error link already reports it.
   */
  private readonly manualAnswer = toSignal(
    toObservable(this.trimmed).pipe(
      debounceTime(MANUAL_SEARCH_DEBOUNCE_MS),
      switchMap((query) =>
        query === ''
          ? of({ query, results: [] })
          : this.apollo
              .query({
                query: manualSearchQuery,
                variables: {
                  lang: this.transloco.getActiveLang(),
                  query,
                  isFailureLogged: false,
                },
                fetchPolicy: 'network-only',
              })
              .pipe(
                map((result) => ({
                  query,
                  results: result.error ? [] : (result.data?.manualSearch ?? []),
                })),
                catchError(() => of({ query, results: [] })),
              ),
      ),
    ),
    { initialValue: { query: '', results: [] } },
  );

  /**
   * Each answer carries the text it answers: while the debounce or the request of a newer text is
   * pending, the rows of the previous text (or of a previous opening) must not show.
   */
  private readonly manualResults = computed(() => {
    const answer = this.manualAnswer();
    return answer.query === this.trimmed() ? answer.results : [];
  });

  /** True after "Show more"; a new text collapses the group again. */
  private readonly manualExpanded = linkedSignal({
    source: this.trimmed,
    computation: () => false,
  });

  private readonly screenGroups = computed<PaletteGroup[]>(() => {
    const url = this.screenUrl();
    const chapterId = url ? this.manual.chapterForRoute(url) : null;
    if (!chapterId) return [];

    const title = this.manual.index().find((chapter) => chapter.id === chapterId)?.title;
    return [
      {
        id: 'onThisScreen',
        rows: [
          {
            id: `chapter:${chapterId}`,
            label: title ?? chapterId,
            choose: () => this.choose(() => this.manualHelp.openHelp(chapterId)),
          },
          ...this.manual
            .actionsForChapter(chapterId)
            .map((action) => this.actionRow('screen-action', action)),
        ],
      },
    ];
  });

  protected readonly groups = computed<PaletteGroup[]>(() => {
    const text = this.trimmed();
    if (!text) return this.screenGroups();

    const groups: PaletteGroup[] = [
      {
        id: 'actions',
        rows: this.manual
          .actions()
          .filter((action) => matchesAllWords(action.label, text))
          .map((action) => this.actionRow('action', action)),
      },
      {
        id: 'goTo',
        rows: this.navigation
          .entries()
          // The groups count too: naming a group lists its screens.
          .filter((entry) => matchesAllWords([...entry.context, entry.title].join(' '), text))
          .map((entry, index) => ({
            id: `nav:${index}`,
            label: entry.title,
            context: entry.context.join(' › '),
            icon: entry.icon,
            choose: () => this.choose(() => void this.router.navigateByUrl(entry.url)),
          })),
      },
      this.manualGroup(),
    ];

    const assistant = this.assistant;
    if (assistant?.isAvailable()) {
      groups.push({
        id: 'assistant',
        rows: [
          { id: 'assistant', label: text, choose: () => this.choose(() => assistant.ask(text)) },
        ],
      });
    }

    return groups.filter((group) => group.rows.length > 0);
  });

  /** Opening and text that the highlight was last reset for; null before the first reset. */
  private highlightKey: string | null = null;
  private activeRowId: string | null = null;
  private watchedCommand: BrnCommand | null = null;

  constructor() {
    // WHY: rows are replaced as the text and the manual results change, so the highlight would
    // stay on a destroyed row and Enter would do nothing. A new text (or opening) goes back to the
    // first row; an asynchronous update (manual answer, assistant availability) keeps the row the
    // user moved to, so Enter chooses what is highlighted.
    effect(() => {
      const command = this.command();
      if (!command) return;
      if (this.watchedCommand !== command) {
        this.watchedCommand = command;
        command.keyManager.change.subscribe(() => {
          this.activeRowId = command.keyManager.activeItem?.safeValue() ?? null;
        });
      }
      this.groups();
      const key = `${this.palette.isOpen()}|${this.trimmed()}`;
      const keptRowId = key === this.highlightKey ? this.activeRowId : null;
      this.highlightKey = key;
      afterNextRender(
        {
          write: () => {
            const kept = keptRowId
              ? command.items().find((item) => item.safeValue() === keptRowId)
              : undefined;
            if (kept) command.keyManager.setActiveItem(kept);
            else command.keyManager.setFirstItemActive();
          },
        },
        { injector: this.injector },
      );
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    const hasModifier = isMacPlatform() ? event.metaKey : event.ctrlKey;
    if (!hasModifier || event.key.toLowerCase() !== 'k') return;

    event.preventDefault();
    this.palette.toggle();
  }

  protected onStateChange(state: BrnDialogState): void {
    if (state === 'closed') this.palette.close();
  }

  private manualGroup(): PaletteGroup {
    const results = this.manualResults();
    const shown = this.manualExpanded() ? results : results.slice(0, MANUAL_COLLAPSED_LIMIT);
    const firstHidden = results[shown.length];
    return {
      id: 'manual',
      rows: shown.map((result) => ({
        id: `manual:${result.id}`,
        label: result.title,
        excerpt: result.excerpt,
        choose: () => this.choose(() => this.manualHelp.openHelp(result.chapterId, result.id)),
      })),
      footer: [
        ...(firstHidden
          ? [
              {
                id: 'manual-more',
                label: 'ShowMore',
                // Stays open; the highlight moves to the first result it reveals.
                choose: () => {
                  this.activeRowId = `manual:${firstHidden.id}`;
                  this.manualExpanded.set(true);
                },
              },
            ]
          : []),
        {
          id: 'manual-page',
          label: 'OpenManual',
          choose: () => this.choose(() => void this.router.navigateByUrl('/manual')),
        },
      ],
    };
  }

  private actionRow(prefix: string, action: GuidedAction & { label: string }): PaletteRow {
    return {
      id: `${prefix}:${action.id}`,
      label: action.label,
      choose: () => this.choose(() => void this.runner.run(action)),
    };
  }

  private choose(act: () => void): void {
    this.palette.close();
    act();
  }
}
