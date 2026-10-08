import {
  Component,
  computed,
  DestroyRef,
  inject,
  Injector,
  runInInjectionContext,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { CurrentAccountService, listContainerClass } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideTableProperties } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { finalize, map, of, switchMap } from 'rxjs';
import {
  definitionDirtyParts,
  draftFromDefinition,
  draftToSavePayload,
  emptyDraft,
  mutateSaveRulesEngineDefinition,
  queryRulesEngineCatalog,
  queryRulesEngineDefinition,
  queryRulesEngineOptions,
  type DefinitionDraft,
  type RulesEngineCatalog,
} from '../data-access';
import type { RulesEngineOptionsLoader } from '../ui/rules-engine-definition-cell.component';
import { RulesEngineDefinitionEditor } from '../ui/rules-engine-definition-editor.component';

/** The two permissions the panel splits its controls on (design D10). */
const PERMISSION_STRUCTURE = 'automation.rulesEngineDefinition.update';
const PERMISSION_ROWS = 'automation.rulesEngineDefinitionRow.update';
const LIST_URL = '/automation/rules-engine-definition';

/**
 * Detail of one definition (`new?entityId=…` or `:id`): the structure and the rules apart, one
 * Save for both. Save returns to the list; leaving with unsaved edits asks first.
 */
@Component({
  selector: 'automation-rules-engine-definition-detail',
  providers: [
    provideTranslocoScope('automation'),
    provideIcons({ lucideArrowLeft, lucideTableProperties }),
  ],
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmSpinnerImports,
    RulesEngineDefinitionEditor,
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between gap-2">
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideTableProperties"
              class="text-[1em]"
            />
            @if (isNew()) {
              {{ t('automation.rules-engine-definition.DetailTitleNew') }}
            } @else if (notFound()) {
              {{ t('automation.rules-engine-definition.DetailNotFoundTitle') }}
            } @else {
              {{ title() || t('automation.rules-engine-definition.TableUntitled') }}
            }
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ t('automation.rules-engine-definition.DetailSubtitle') }}
          </p>
        </div>
        <button
          data-testid="back"
          type="button"
          variant="outline"
          hlmBtn
          (click)="onBack()"
        >
          <ng-icon name="lucideArrowLeft" />
          {{ t('automation.rules-engine-definition.DetailBack') }}
        </button>
      </div>

      @if (loading()) {
        <div
          role="status"
          class="flex justify-center py-6"
          [attr.aria-label]="t('automation.rules-engine-definition.DetailLoading')"
        >
          <hlm-spinner />
        </div>
      } @else if (editing(); as draft) {
        @if (catalog(); as catalog) {
          <automation-rules-engine-definition-editor
            [canEditRows]="canEditRows()"
            [canEditStructure]="canEditStructure()"
            [catalog]="catalog"
            [draft]="draft"
            [loadOptions]="loadOptions"
            [saving]="saving()"
            (draftChange)="working.set($event)"
            (save)="onSave($event)"
          />
        }
      } @else {
        <p
          data-testid="not-found"
          class="text-muted-foreground text-sm"
        >
          {{ t('automation.rules-engine-definition.DetailNotFound') }}
        </p>
      }

      <hlm-alert-dialog (closed)="answer(false)">
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('automation.rules-engine-definition.LeaveTitle') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('automation.rules-engine-definition.LeaveMessage') }}
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button
              hlmAlertDialogCancel
              (click)="ctx.close()"
            >
              {{ t('automation.rules-engine-definition.LeaveStay') }}
            </button>
            <button
              hlmAlertDialogAction
              (click)="answer(true); ctx.close()"
            >
              {{ t('automation.rules-engine-definition.LeaveConfirm') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </div>
  `,
})
export default class RulesEngineDefinitionDetailPage {
  private readonly account = inject(CurrentAccountService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly leaveDialog = viewChild(HlmAlertDialog);

  protected readonly containerClass = listContainerClass('standalone');

  protected readonly canEditStructure = computed(() =>
    this.account.hasPermission(PERMISSION_STRUCTURE),
  );
  protected readonly canEditRows = computed(() => this.account.hasPermission(PERMISSION_ROWS));

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly catalog = signal<RulesEngineCatalog | null>(null);
  /** The definition as persisted (or the empty draft of a new one): the editor's starting point. */
  protected readonly editing = signal<DefinitionDraft | null>(null);
  /** The editor's current edits; they only leave this signal through a successful Save. */
  protected readonly working = signal<DefinitionDraft | null>(null);

  protected readonly isNew = signal(false);
  protected readonly title = computed(() => this.editing()?.name.trim() ?? '');
  /** Nothing to edit once the load ended: unknown id, failed load, or `/new` without an entity. */
  protected readonly notFound = computed(() => !this.loading() && !this.editing());

  private readonly isDirty = computed(() => {
    const original = this.editing();
    const current = this.working();

    if (!original || !current) {
      return false;
    }

    const parts = definitionDirtyParts(original, current);

    return parts.structure || parts.rows;
  });

  private resolveLeave: ((accepted: boolean) => void) | null = null;

  /** The cell asks for options without owning an injection context: the fetcher needs one. */
  protected readonly loadOptions: RulesEngineOptionsLoader = (payload) =>
    this.inContext(() => queryRulesEngineOptions(payload));

  constructor() {
    const route = inject(ActivatedRoute).snapshot;
    const id = route.paramMap.get('id');
    const entityId = route.queryParamMap.get('entityId');

    if (id) {
      this.loadExisting(id);
    } else if (entityId) {
      this.isNew.set(true);
      this.loadNew(entityId);
    }
  }

  /** The route's `canDeactivate`: leaving with unsaved edits asks first. */
  canLeave(): Promise<boolean> {
    if (!this.isDirty()) {
      return Promise.resolve(true);
    }

    return new Promise((resolve) => {
      this.resolveLeave = resolve;
      this.leaveDialog()?.open();
    });
  }

  /** Also reached by closing the dialog with Escape: then the answer is "no". */
  protected answer(accepted: boolean): void {
    this.resolveLeave?.(accepted);
    this.resolveLeave = null;
  }

  // ─── load ──────────────────────────────────────────────────────────────

  private loadNew(entityId: string): void {
    this.loading.set(true);
    this.inContext(() => queryRulesEngineCatalog(entityId))
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (catalog) => {
          this.catalog.set(catalog);
          this.open(emptyDraft(entityId, crypto.randomUUID()));
        },
        // The error link has already shown the translated message.
        error: () => undefined,
      });
  }

  private loadExisting(id: string): void {
    this.loading.set(true);
    this.inContext(() => queryRulesEngineDefinition(id))
      .pipe(
        switchMap((definition) =>
          definition
            ? this.inContext(() => queryRulesEngineCatalog(definition.entityId)).pipe(
                map((catalog) => ({ catalog, draft: draftFromDefinition(definition) })),
              )
            : of(null),
        ),
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (loaded) => {
          if (loaded) {
            this.catalog.set(loaded.catalog);
            this.open(loaded.draft);
          }
        },
        error: () => undefined,
      });
  }

  private open(draft: DefinitionDraft): void {
    this.editing.set(draft);
    this.working.set(draft);
  }

  // ─── save ──────────────────────────────────────────────────────────────

  protected onSave(draft: DefinitionDraft): void {
    // The editor disables its button while saving; this keeps a second submission out regardless.
    if (this.saving()) {
      return;
    }

    this.saving.set(true);
    this.inContext(() => mutateSaveRulesEngineDefinition(draftToSavePayload(draft)))
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (saved) => {
          // What was saved is now the baseline, so leaving no longer counts as losing edits.
          this.open(saved ? draftFromDefinition(saved) : draft);
          toast.success(this.transloco.translate('Saved.M'));
          this.goToList(draft.entityId);
        },
        // The error link shows the translated message; `working` keeps the user's edits.
        error: () => undefined,
      });
  }

  protected onBack(): void {
    const entityId = this.editing()?.entityId;

    if (entityId) {
      this.goToList(entityId);
    } else {
      // The list falls back to the first entity when the query parameter is absent.
      this.router.navigate([LIST_URL]);
    }
  }

  private goToList(entityId: string): void {
    this.router.navigate([LIST_URL], { queryParams: { entityId } });
  }

  private inContext<T>(run: () => T): T {
    return runInInjectionContext(this.injector, run);
  }
}
