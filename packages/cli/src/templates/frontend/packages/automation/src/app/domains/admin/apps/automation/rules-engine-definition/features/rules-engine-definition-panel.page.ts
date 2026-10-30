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
import { ActivatedRoute, Router } from '@angular/router';
import { CurrentAccountService, deriveLanguageLoadedSignal, listContainerClass } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideTableProperties } from '@ng-icons/lucide';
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
  AutomationRulesEngineOperatorValueKindEnum,
} from '@src/src/app/aurora.types';
import { finalize, forkJoin, type Observable, type Subscription } from 'rxjs';
import {
  actionParameters,
  draftFromDefinition,
  moveItem,
  mutateDeleteRulesEngineDefinition,
  mutateReorderRulesEngineDefinitionRows,
  mutateReorderRulesEngineDefinitions,
  optionsTargetKey,
  PARAMETER_TYPE,
  queryRulesEngineCatalog,
  queryRulesEngineDefinitions,
  queryRulesEngineOptions,
  type DefinitionDraft,
  type OptionLabelLookup,
  type OptionsTarget,
  type RulesEngineCatalog,
  type RulesEngineEntityRow,
} from '../data-access';
import {
  RulesEngineDefinitionTable,
  type RulesEngineRowDrop,
} from '../ui/rules-engine-definition-table.component';

/** The two permissions the panel splits its controls on (design D10). */
const PERMISSION_STRUCTURE = 'automation.rulesEngineDefinition.update';
const PERMISSION_ROWS = 'automation.rulesEngineDefinitionRow.update';

/** One options query: the target whose stored codes are resolved together. */
interface OptionsRequest {
  target: OptionsTarget;
  codes: Set<string>;
}

function labelKey(target: OptionsTarget, code: string): string {
  return `${optionsTargetKey(target)}\u0000${code}`;
}

/**
 * The stored codes of the definitions grouped by what resolves them, so each target costs one
 * options query however many cells hold a code.
 */
function collectOptionsTargets(
  definitions: readonly DefinitionDraft[],
  catalog: RulesEngineCatalog,
): OptionsRequest[] {
  const targets = new Map<string, OptionsRequest>();
  const add = (target: OptionsTarget, code: unknown): void => {
    if (typeof code === 'string' && code !== '') {
      const key = optionsTargetKey(target);

      (targets.get(key) ?? targets.set(key, { target, codes: new Set() }).get(key)!).codes.add(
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
        operator &&
        operator.valueKind !== AutomationRulesEngineOperatorValueKindEnum.NONE &&
        (field.valueType === AutomationRulesEngineFieldValueTypeEnum.OPTIONS ||
          field.valueType === AutomationRulesEngineFieldValueTypeEnum.REFERENCE)
      ) {
        for (const row of definition.rows) {
          const cell = row.cells[column.id];

          add({ fieldCode: field.code }, cell?.value);

          for (const value of cell?.values ?? []) {
            add({ fieldCode: field.code }, value);
          }
        }
      }
    }
  }

  return [...targets.values()];
}

@Component({
  selector: 'automation-rules-engine-definition-panel',
  providers: [
    provideTranslocoScope('automation'),
    provideIcons({ lucidePlus, lucideTableProperties }),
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
                <automation-rules-engine-definition-table
                  [canEditRows]="canEditRows()"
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

      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('automation.rules-engine-definition.DeleteTitle') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: definitionToDelete()?.name }) }}
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button
              hlmAlertDialogCancel
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              hlmAlertDialogAction
              (click)="onConfirmDelete(); ctx.close()"
            >
              {{ t('Delete') }}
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
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  protected readonly containerClass = listContainerClass('standalone');
  protected readonly entitySelectId = 'rules-engine-panel-entity';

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
  /** Re-emits when the `automation` scope finishes loading for the active language. */
  private readonly languageLoaded = deriveLanguageLoadedSignal(
    this.transloco,
    signal('automation'),
  );
  protected readonly labelOf = computed<OptionLabelLookup>(() => {
    this.languageLoaded();

    const labels = this.optionLabels();
    const catalog = this.catalog();
    const booleanKeys = new Map([
      ['true', 'automation.rules-engine-definition.CellYes'],
      ['false', 'automation.rules-engine-definition.CellNo'],
    ]);

    return (code, target) => {
      const isBoolean =
        'fieldCode' in target &&
        catalog?.fields.some(
          (field) =>
            field.code === target.fieldCode &&
            field.valueType === AutomationRulesEngineFieldValueTypeEnum.BOOLEAN,
        );

      const booleanKey = isBoolean ? booleanKeys.get(code) : undefined;

      return booleanKey ? this.transloco.translate(booleanKey) : labels.get(labelKey(target, code));
    };
  });
  protected readonly loading = signal(false);
  private readonly reordering = signal(false);

  private loadSubscription: Subscription | null = null;
  constructor() {
    const requested = inject(ActivatedRoute).snapshot.queryParamMap.get('entityId');
    const initial = this.entities.find((entity) => entity.id === requested) ?? this.entities[0];

    if (initial) {
      this.loadEntity(initial.id);
    }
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

  // ─── navigation ────────────────────────────────────────────────────────

  protected onNew(): void {
    const entityId = this.entityId();

    if (entityId) {
      this.router.navigate(['/automation/rules-engine-definition/new'], {
        queryParams: { entityId },
      });
    }
  }

  protected onEdit(definition: DefinitionDraft): void {
    this.router.navigate(['/automation/rules-engine-definition', definition.id]);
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

              for (const option of options) {
                next.set(labelKey(target, option.code), option.label);
              }

              return next;
            }),
          error: () => undefined,
        });
    }
  }

  // ─── delete ────────────────────────────────────────────────────────────

  protected readonly definitionToDelete = signal<DefinitionDraft | null>(null);

  protected onRemove(definition: DefinitionDraft): void {
    this.definitionToDelete.set(definition);
    this.deleteDialog()?.open();
  }

  protected onConfirmDelete(): void {
    const definition = this.definitionToDelete();

    if (!definition) {
      return;
    }

    this.inContext(() => mutateDeleteRulesEngineDefinition(definition.id)).subscribe({
      next: () => {
        this.definitions.update((definitions) =>
          definitions.filter((candidate) => candidate.id !== definition.id),
        );
        toast.success(this.transloco.translate('Deleted.M'));
      },
      // The error link shows the translated message; the definition stays listed.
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

  private inContext<T>(run: () => T): T {
    return runInInjectionContext(this.injector, run);
  }
}
