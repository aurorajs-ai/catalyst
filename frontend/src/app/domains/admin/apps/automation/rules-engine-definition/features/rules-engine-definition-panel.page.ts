import { CdkDrag, CdkDropList, type CdkDragDrop } from '@angular/cdk/drag-drop';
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
import { ActivatedRoute } from '@angular/router';
import { CurrentAccountService, listContainerClass } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideTableProperties, lucideX } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  AutomationRulesEngineDefinitionColumnKindEnum,
  AutomationRulesEngineFieldValueTypeEnum,
} from '@src/src/app/aurora.types';
import { finalize, forkJoin, type Observable, type Subscription } from 'rxjs';
import {
  actionParameters,
  definitionDirtyParts,
  draftFromDefinition,
  draftToSavePayload,
  emptyDraft,
  moveItem,
  mutateDeleteRulesEngineDefinition,
  mutateReorderRulesEngineDefinitionRows,
  mutateReorderRulesEngineDefinitions,
  mutateSaveRulesEngineDefinition,
  PARAMETER_TYPE,
  queryRulesEngineCatalog,
  queryRulesEngineDefinitions,
  queryRulesEngineOptions,
  type DefinitionDraft,
  type OptionLabelLookup,
  type RulesEngineCatalog,
  type RulesEngineEntityRow,
} from '../data-access';
import type { RulesEngineOptionsLoader } from '../ui/rules-engine-definition-cell.component';
import { RulesEngineDefinitionEditor } from '../ui/rules-engine-definition-editor.component';
import {
  RulesEngineDefinitionTable,
  type RulesEngineRowDrop,
} from '../ui/rules-engine-definition-table.component';

/** The two permissions the panel splits its controls on (design D10). */
const PERMISSION_STRUCTURE = 'automation.rulesEngineDefinition.update';
const PERMISSION_ROWS = 'automation.rulesEngineDefinitionRow.update';

/** One options query: the field or the action parameter whose codes are resolved together. */
interface OptionsTarget {
  key: string;
  target: { fieldCode: string } | { actionTypeCode: string; parameterCode: string };
  codes: Set<string>;
}

/** Condition values have no parameter code; the lookup keys them by an empty one. */
function labelKey(parameterCode: string | null, code: string): string {
  return `${parameterCode ?? ''}\u0000${code}`;
}

/**
 * The stored codes of the definitions grouped by what resolves them, so each target costs one
 * options query however many cells hold a code.
 */
function collectOptionsTargets(
  definitions: readonly DefinitionDraft[],
  catalog: RulesEngineCatalog,
): OptionsTarget[] {
  const targets = new Map<string, OptionsTarget>();
  const add = (key: string, target: OptionsTarget['target'], code: unknown): void => {
    if (typeof code === 'string' && code !== '') {
      (targets.get(key) ?? targets.set(key, { key, target, codes: new Set() }).get(key)!).codes.add(
        code,
      );
    }
  };

  for (const definition of definitions) {
    for (const column of definition.columns) {
      if (column.kind === AutomationRulesEngineDefinitionColumnKindEnum.ACTION) {
        const actionType = catalog.actionTypes.find((type) => type.id === column.actionTypeId);

        for (const parameter of actionType ? actionParameters(actionType) : []) {
          if (
            parameter.type === PARAMETER_TYPE.OPTIONS ||
            parameter.type === PARAMETER_TYPE.REFERENCE
          ) {
            for (const row of definition.rows) {
              add(
                `${actionType!.code}.${parameter.code}`,
                { actionTypeCode: actionType!.code, parameterCode: parameter.code },
                row.cells[column.id]?.parameters?.[parameter.code],
              );
            }
          }
        }

        continue;
      }

      const field = catalog.fields.find((candidate) => candidate.id === column.fieldId);
      const operator = catalog.operators.find((candidate) => candidate.id === column.operatorId);

      if (
        field &&
        operator?.requiresValue &&
        (field.valueType === AutomationRulesEngineFieldValueTypeEnum.OPTIONS ||
          field.valueType === AutomationRulesEngineFieldValueTypeEnum.REFERENCE)
      ) {
        for (const row of definition.rows) {
          add(field.code, { fieldCode: field.code }, row.cells[column.id]?.value);
        }
      }
    }
  }

  return [...targets.values()];
}

/** What the one confirmation dialog is asking; `name` fills the delete message. */
interface Confirmation {
  kind: 'discard' | 'delete';
  name: string;
}

@Component({
  selector: 'automation-rules-engine-definition-panel',
  providers: [
    provideTranslocoScope('automation'),
    provideIcons({ lucidePlus, lucideTableProperties, lucideX }),
  ],
  imports: [
    CdkDrag,
    CdkDropList,
    TranslocoDirective,
    NgIcon,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmCardImports,
    HlmFieldImports,
    HlmNativeSelectImports,
    HlmSpinnerImports,
    RulesEngineDefinitionEditor,
    RulesEngineDefinitionTable,
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideTableProperties"
              class="text-[1em]"
            />
            {{ t('automation.rules-engine-definition.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ t('automation.rules-engine-definition.Subtitle') }}
          </p>
        </div>
        @if (canEditStructure() && entityId()) {
          <button
            data-testid="new-definition"
            type="button"
            hlmBtn
            (click)="onNew()"
          >
            <ng-icon name="lucidePlus" />
            {{ t('automation.rules-engine-definition.NewDefinition') }}
          </button>
        }
      </div>

      @if (entities.length === 0) {
        <p class="text-muted-foreground text-sm">
          {{ t('automation.rules-engine-definition.NoEntities') }}
        </p>
      } @else {
        <div
          class="max-w-sm"
          hlmField
        >
          <label
            [for]="entitySelectId"
            hlmFieldLabel
          >
            {{ t('automation.rules-engine-definition.EntityLabel') }}
          </label>
          <hlm-native-select
            [disabled]="editing() !== null"
            [selectId]="entitySelectId"
            [value]="entityId() ?? ''"
            (valueChange)="onEntityChange($event)"
          >
            @for (entity of entities; track entity.id) {
              <option
                [selected]="entity.id === entityId()"
                [value]="entity.id"
                hlmNativeSelectOption
              >
                {{ entity.label }}
              </option>
            }
          </hlm-native-select>
        </div>
      }

      @if (loading()) {
        <div
          role="status"
          class="flex justify-center py-6"
          [attr.aria-label]="t('automation.rules-engine-definition.LoadingDefinitions')"
        >
          <hlm-spinner />
        </div>
      } @else if (catalog(); as catalog) {
        @if (editing(); as draft) {
          <section
            [attr.aria-labelledby]="editorHeadingId"
            hlmCard
          >
            <div
              class="flex flex-col gap-4"
              hlmCardContent
            >
              <div class="flex items-center justify-between gap-2">
                <h2
                  class="text-base font-semibold"
                  [id]="editorHeadingId"
                >
                  @if (isNewDefinition()) {
                    {{ t('automation.rules-engine-definition.EditorHeadingNew') }}
                  } @else {
                    {{
                      t('automation.rules-engine-definition.EditorHeadingEdit', {
                        name: draft.name,
                      })
                    }}
                  }
                </h2>
                <button
                  data-testid="close-editor"
                  type="button"
                  [attr.aria-label]="t('automation.rules-engine-definition.CloseEditor')"
                  variant="ghost"
                  size="icon-sm"
                  hlmBtn
                  (click)="onCloseEditor()"
                >
                  <ng-icon name="lucideX" />
                </button>
              </div>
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
            </div>
          </section>
        }

        <div
          class="flex flex-col gap-3"
          [cdkDropListDisabled]="!canEditStructure()"
          cdkDropList
          (cdkDropListDropped)="onDefinitionDrop($event)"
        >
          @for (definition of definitions(); track definition.id; let index = $index) {
            <div
              hlmCard
              cdkDrag
            >
              <div hlmCardContent>
                <!-- Rows of the edited definition stay put: Save sends the editor's row order. -->
                <automation-rules-engine-definition-table
                  [canEditRows]="canEditRows() && editing()?.id !== definition.id"
                  [canEditStructure]="canEditStructure()"
                  [catalog]="catalog"
                  [definition]="definition"
                  [labelOf]="labelOf()"
                  (definitionShift)="onDefinitionShift(index, $event)"
                  (edit)="onEdit(definition)"
                  (remove)="onRemove(definition)"
                  (rowDrop)="onRowDrop(definition.id, $event)"
                />
              </div>
            </div>
          } @empty {
            <p class="text-muted-foreground text-sm">
              {{ t('automation.rules-engine-definition.NoDefinitions') }}
            </p>
          }
        </div>
      }

      <hlm-alert-dialog (closed)="answer(false)">
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            @if (confirmation()?.kind === 'delete') {
              <h2 hlmAlertDialogTitle>
                {{ t('automation.rules-engine-definition.DeleteTitle') }}
              </h2>
              <p hlmAlertDialogDescription>
                {{ t('DeleteConfirmation', { name: confirmation()?.name }) }}
              </p>
            } @else {
              <h2 hlmAlertDialogTitle>
                {{ t('automation.rules-engine-definition.DiscardTitle') }}
              </h2>
              <p hlmAlertDialogDescription>
                {{ t('automation.rules-engine-definition.DiscardMessage') }}
              </p>
            }
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button
              hlmAlertDialogCancel
              (click)="ctx.close()"
            >
              @if (confirmation()?.kind === 'delete') {
                {{ t('Cancel') }}
              } @else {
                {{ t('automation.rules-engine-definition.DiscardKeep') }}
              }
            </button>
            <button
              hlmAlertDialogAction
              (click)="answer(true); ctx.close()"
            >
              @if (confirmation()?.kind === 'delete') {
                {{ t('Delete') }}
              } @else {
                {{ t('automation.rules-engine-definition.DiscardConfirm') }}
              }
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </div>
  `,
})
export default class RulesEngineDefinitionPanelPage {
  private readonly account = inject(CurrentAccountService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly transloco = inject(TranslocoService);
  private readonly confirmDialog = viewChild(HlmAlertDialog);

  protected readonly containerClass = listContainerClass('standalone');
  protected readonly entitySelectId = 'rules-engine-panel-entity';
  protected readonly editorHeadingId = 'rules-engine-panel-editor-heading';

  protected readonly entities: RulesEngineEntityRow[] =
    inject(ActivatedRoute).snapshot.data['entities'] ?? [];

  protected readonly canEditStructure = computed(() =>
    this.account.hasPermission(PERMISSION_STRUCTURE),
  );
  protected readonly canEditRows = computed(() => this.account.hasPermission(PERMISSION_ROWS));

  protected readonly entityId = signal<string | null>(null);
  protected readonly catalog = signal<RulesEngineCatalog | null>(null);
  /** The persisted definitions of the chosen entity, in execution order. */
  protected readonly definitions = signal<DefinitionDraft[]>([]);
  /** Resolved option labels by `labelKey`; a code without one shows as stored. */
  private readonly optionLabels = signal<ReadonlyMap<string, string>>(new Map());
  protected readonly labelOf = computed<OptionLabelLookup>(() => {
    const labels = this.optionLabels();

    return (code, parameterCode) => labels.get(labelKey(parameterCode, code));
  });
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  private readonly reordering = signal(false);

  /** The definition the editor opened with (persisted, or the empty draft of a new one). */
  protected readonly editing = signal<DefinitionDraft | null>(null);
  /** The editor's current edits; they only leave this signal through a successful Save. */
  protected readonly working = signal<DefinitionDraft | null>(null);
  protected readonly confirmation = signal<Confirmation | null>(null);

  protected readonly isNewDefinition = computed(() => {
    const draft = this.editing();

    return draft !== null && !this.definitions().some((definition) => definition.id === draft.id);
  });

  private readonly isDirty = computed(() => {
    const original = this.editing();
    const current = this.working();

    if (!original || !current) {
      return false;
    }

    const parts = definitionDirtyParts(original, current);

    return parts.structure || parts.rows;
  });

  private loadSubscription: Subscription | null = null;
  private resolveConfirmation: ((accepted: boolean) => void) | null = null;

  /** The cell asks for options without owning an injection context: the fetcher needs one. */
  protected readonly loadOptions: RulesEngineOptionsLoader = (payload) =>
    this.inContext(() => queryRulesEngineOptions(payload));

  constructor() {
    const first = this.entities[0];

    if (first) {
      this.loadEntity(first.id);
    }
  }

  /** The route's `canDeactivate`: leaving with unsaved edits asks first. */
  canLeave(): Promise<boolean> {
    return this.confirmDiscard();
  }

  // ─── entity ────────────────────────────────────────────────────────────

  protected onEntityChange(entityId: string | null | undefined): void {
    if (entityId && entityId !== this.entityId()) {
      this.loadEntity(entityId);
    }
  }

  private loadEntity(entityId: string): void {
    // Unsubscribing first: the old request's `finalize` must not clear the new request's flag.
    this.loadSubscription?.unsubscribe();
    this.entityId.set(entityId);
    this.catalog.set(null);
    this.definitions.set([]);
    this.optionLabels.set(new Map());
    this.loading.set(true);
    this.loadSubscription = forkJoin({
      catalog: this.inContext(() => queryRulesEngineCatalog(entityId)),
      definitions: this.inContext(() => queryRulesEngineDefinitions(entityId)),
    })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ catalog, definitions }) => {
          this.catalog.set(catalog);
          this.definitions.set(definitions.map(draftFromDefinition));
          this.resolveLabels(this.definitions());
        },
        // The error link has already shown the translated message.
        error: () => undefined,
      });
  }

  // ─── editor ────────────────────────────────────────────────────────────

  protected async onNew(): Promise<void> {
    const entityId = this.entityId();

    if (entityId && (await this.confirmDiscard())) {
      this.openEditor(emptyDraft(entityId, crypto.randomUUID()));
    }
  }

  protected async onEdit(definition: DefinitionDraft): Promise<void> {
    if (await this.confirmDiscard()) {
      this.openEditor(definition);
    }
  }

  protected async onCloseEditor(): Promise<void> {
    if (await this.confirmDiscard()) {
      this.openEditor(null);
    }
  }

  private openEditor(draft: DefinitionDraft | null): void {
    this.editing.set(draft);
    this.working.set(draft);
  }

  protected onSave(draft: DefinitionDraft): void {
    // The editor disables its button while saving; this keeps a second submission out regardless.
    if (this.saving()) {
      return;
    }

    this.saving.set(true);
    this.inContext(() => mutateSaveRulesEngineDefinition(draftToSavePayload(draft)))
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (saved) => (saved ? this.applySaved(draftFromDefinition(saved)) : this.reload()),
        // The error link shows the translated message; `working` keeps the user's edits.
        error: () => undefined,
      });
  }

  private applySaved(persisted: DefinitionDraft): void {
    this.definitions.update((definitions) =>
      definitions.some((definition) => definition.id === persisted.id)
        ? definitions.map((definition) => (definition.id === persisted.id ? persisted : definition))
        : [...definitions, persisted],
    );

    this.resolveLabels([persisted]);

    if (this.editing()?.id === persisted.id) {
      this.openEditor(persisted);
    }

    toast.success(this.transloco.translate('Saved.M'));
  }

  /** A save the server answered with nothing: show what is persisted. */
  private reload(): void {
    const entityId = this.entityId();

    if (entityId) {
      this.inContext(() => queryRulesEngineDefinitions(entityId))
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((definitions) => this.definitions.set(definitions.map(draftFromDefinition)));
    }
  }

  /** Labels arrive after the first render: the table shows the code until they do. */
  private resolveLabels(definitions: readonly DefinitionDraft[]): void {
    const entityId = this.entityId();
    const catalog = this.catalog();

    if (!entityId || !catalog) {
      return;
    }

    for (const { target, codes } of collectOptionsTargets(definitions, catalog)) {
      this.inContext(() => queryRulesEngineOptions({ entityId, ...target, codes: [...codes] }))
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (options) =>
            this.optionLabels.update((labels) => {
              const next = new Map(labels);
              const parameterCode = 'parameterCode' in target ? target.parameterCode : null;

              for (const option of options) {
                next.set(labelKey(parameterCode, option.code), option.label);
              }

              return next;
            }),
          error: () => undefined,
        });
    }
  }

  // ─── delete ────────────────────────────────────────────────────────────

  protected async onRemove(definition: DefinitionDraft): Promise<void> {
    const name =
      definition.name.trim() ||
      this.transloco.translate('automation.rules-engine-definition.TableUntitled');

    if (!(await this.ask({ kind: 'delete', name }))) {
      return;
    }

    this.inContext(() => mutateDeleteRulesEngineDefinition(definition.id)).subscribe({
      next: () => {
        this.definitions.update((definitions) =>
          definitions.filter((candidate) => candidate.id !== definition.id),
        );

        if (this.editing()?.id === definition.id) {
          this.openEditor(null);
        }

        toast.success(this.transloco.translate('Deleted.M'));
      },
      error: () => undefined,
    });
  }

  // ─── reorder ───────────────────────────────────────────────────────────

  protected onDefinitionDrop(event: CdkDragDrop<unknown>): void {
    this.reorderDefinitions(event.previousIndex, event.currentIndex);
  }

  protected onDefinitionShift(index: number, step: -1 | 1): void {
    this.reorderDefinitions(index, index + step);
  }

  private reorderDefinitions(from: number, to: number): void {
    const entityId = this.entityId();
    const previous = this.definitions();

    if (!entityId || this.reordering() || from === to || to < 0 || to >= previous.length) {
      return;
    }

    const next = moveItem(previous, from, to);

    this.definitions.set(next);
    this.persistOrder(
      () =>
        mutateReorderRulesEngineDefinitions({
          entityId,
          definitionIds: next.map((definition) => definition.id),
        }),
      previous,
    );
  }

  protected onRowDrop(definitionId: string, drop: RulesEngineRowDrop): void {
    const previous = this.definitions();

    if (this.reordering()) {
      return;
    }

    const next = previous.map((definition) =>
      definition.id === definitionId
        ? { ...definition, rows: moveItem(definition.rows, drop.previousIndex, drop.currentIndex) }
        : definition,
    );
    const moved = next.find((definition) => definition.id === definitionId);

    if (!moved) {
      return;
    }

    this.definitions.set(next);
    this.persistOrder(
      () =>
        mutateReorderRulesEngineDefinitionRows({
          definitionId,
          rowIds: moved.rows.map((row) => row.id),
        }),
      previous,
    );
  }

  /** Optimistic move: the list already shows the new order; a rejection puts `previous` back. */
  private persistOrder(request: () => Observable<unknown>, previous: DefinitionDraft[]): void {
    this.reordering.set(true);
    this.inContext(request)
      .pipe(finalize(() => this.reordering.set(false)))
      .subscribe({
        error: () => this.definitions.set(previous),
      });
  }

  // ─── confirmation ──────────────────────────────────────────────────────

  private confirmDiscard(): Promise<boolean> {
    return this.isDirty() ? this.ask({ kind: 'discard', name: '' }) : Promise.resolve(true);
  }

  private ask(confirmation: Confirmation): Promise<boolean> {
    return new Promise((resolve) => {
      this.resolveConfirmation = resolve;
      this.confirmation.set(confirmation);
      this.confirmDialog()?.open();
    });
  }

  /** Also reached by closing the dialog with Escape: then the answer is "no". */
  protected answer(accepted: boolean): void {
    this.resolveConfirmation?.(accepted);
    this.resolveConfirmation = null;
  }

  private inContext<T>(run: () => T): T {
    return runInInjectionContext(this.injector, run);
  }
}
