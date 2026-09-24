/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-parent.aurora.yaml
 */
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  applyEach,
  disabled,
  form,
  FormField,
  maxLength,
  required,
  submit,
} from '@angular/forms/signals';
import {
  buildCustomFieldCaptureModel,
  buildCustomFieldSubmission,
  customFieldCaptureEntrySchema,
  CustomFieldCaptureForm,
  CustomFieldCatalogService,
  customFieldGroupHasErrors,
  mergeCustomFieldCaptureModel,
  orderCustomFieldGroups,
  ValidationMessagePipe,
  type CustomFieldCaptureValue,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { type FixtureCustomFieldParent } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-custom-field-parent-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTabsImports,
    HlmCardImports,
    NgTemplateOutlet,
    CustomFieldCaptureForm,
  ],
  providers: [provideTranslocoScope('fixture')],
  template: `
    <ng-container *transloco="let t; scope: 'fixture'">
      <ng-template #staticFields>
        <div class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
          <h4 class="col-span-full text-sm font-semibold">
            {{ t('fixture.custom-field-parent.Identification') }}
          </h4>
          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('fixture.custom-field-parent.Code') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="code"
              aria-required="true"
              [formField]="signalForm.code"
              hlmInput
            />
            @for (error of signalForm.code().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('fixture.custom-field-parent.Name') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="name"
              aria-required="true"
              [formField]="signalForm.name"
              hlmInput
            />
            @for (error of signalForm.name().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        </div>
      </ng-template>
      <form
        id="custom-field-parent-form"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        @if (customFieldTabGroups().length > 0) {
          <div
            [tab]="activeTab()"
            hlmTabs
            (tabActivated)="activeTab.set($event)"
          >
            <hlm-tabs-list class="w-full">
              <button
                type="button"
                hlmTabsTrigger="main"
              >
                {{ t('fixture.custom-field-parent.CustomFieldParent') }}
                @if (mainHasErrors()) {
                  <span class="text-destructive ml-1">!</span>
                }
              </button>
              @for (group of customFieldTabGroups(); track group.groupId) {
                <button
                  type="button"
                  [hlmTabsTrigger]="group.groupId"
                >
                  @if (group.icon) {
                    <img
                      alt=""
                      class="mr-1 inline-block size-4 align-text-bottom"
                      [src]="group.icon"
                    />
                  }
                  {{ group.label }}
                  @if (customFieldGroupTabIdsWithErrors().has(group.groupId)) {
                    <span class="text-destructive ml-1">!</span>
                  }
                </button>
              }
            </hlm-tabs-list>
            <div hlmTabsContent="main">
              <section
                class="max-w-lg"
                hlmCard
              >
                <div hlmCardHeader>
                  <h3 hlmCardTitle>
                    {{ t('fixture.custom-field-parent.CustomFieldParentDetails') }}
                  </h3>
                  <p hlmCardDescription>
                    {{ t('fixture.custom-field-parent.CustomFieldParentDetailsDescription') }}
                  </p>
                </div>
                <div hlmCardContent>
                  <ng-container *ngTemplateOutlet="staticFields" />
                  <au-custom-field-capture-form
                    [fields]="signalForm.customFieldValues"
                    [groups]="customFieldSectionGroups()"
                  />
                </div>
              </section>
            </div>
            @for (group of customFieldTabGroups(); track group.groupId) {
              <div [hlmTabsContent]="group.groupId">
                <section hlmCard>
                  <div hlmCardHeader>
                    <h3
                      class="flex items-center gap-2"
                      hlmCardTitle
                    >
                      @if (group.icon) {
                        <img
                          alt=""
                          class="size-4"
                          [src]="group.icon"
                        />
                      }
                      {{ group.label }}
                    </h3>
                  </div>
                  <div hlmCardContent>
                    <au-custom-field-capture-form
                      [fields]="signalForm.customFieldValues"
                      [groups]="[group]"
                      [showGroupHeader]="false"
                    />
                  </div>
                </section>
              </div>
            }
          </div>
        } @else {
          <section
            class="max-w-lg"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('fixture.custom-field-parent.CustomFieldParentDetails') }}</h3>
              <p hlmCardDescription>
                {{ t('fixture.custom-field-parent.CustomFieldParentDetailsDescription') }}
              </p>
            </div>
            <div hlmCardContent>
              <ng-container *ngTemplateOutlet="staticFields" />
              <au-custom-field-capture-form
                [fields]="signalForm.customFieldValues"
                [groups]="customFieldSectionGroups()"
              />
            </div>
          </section>
        }
      </form>
    </ng-container>
  `,
})
export class CustomFieldParentFormComponent {
  // inputs
  readonly initial = input<FixtureCustomFieldParent | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): distinct from `mode`,
  // which stays the ROUTE/presentation mode — it drives the verb and title
  // upstream (view-frame.eta, the detail shell's breadcrumb) and is
  // untouched by this input. `transportMode`, when bound, is the mode this
  // save actually travels as. The two diverge on an embedded-i18n
  // aggregate's "create the first translation of an EXISTING row" route
  // (`new/:id/:langId`): the route mode is 'new', but the row already
  // exists, so the save goes out as an update. Optional and always
  // declared (like `mode`) — falls back to `mode()` wherever the caller has
  // nothing different to report, which is every non-i18n or table-strategy
  // caller.
  readonly transportMode = input<'new' | 'edit'>();
  // D3: true while editing a translation whose language is not the base one —
  // disables every field in getNotI18nProperties (only the isI18n fields stay editable).
  readonly disableNotI18nFields = input<boolean>(false);

  // outputs
  readonly save = output<FixtureCustomFieldParent>();
  readonly cancel = output<void>();

  // custom fields (migrate-custom-field-capture-to-signal-forms, D1-D4)
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('FixtureCustomFieldParent'),
    {
      initialValue: { groups: [] },
    },
  );
  protected readonly customFieldGroups = computed(() =>
    orderCustomFieldGroups(this.customFieldCatalog().groups),
  );
  // The GraphQL-codegen'd read type for the nullable-list relation
  // (`[<Aggregate>CustomFieldValue]`) is `Maybe<T>[]` — individual elements
  // may be null, not only the list itself — the value must be filtered
  // before it feeds `buildCustomFieldCaptureModel`.
  protected readonly customFieldValuesInitial = computed(() =>
    (this.initial()?.customFieldValues ?? []).filter(
      (value): value is NonNullable<typeof value> => value != null,
    ),
  );
  /* add-encrypted-custom-field-type, design.md D6: the persisted rows still arrive for an
     ENCRYPTED definition (only the value column is masked) — a required ENCRYPTED with an
     already-persisted row counts as answered without re-typing it. */
  protected readonly customFieldPersistedDefinitionIds = computed(
    () => new Set(this.customFieldValuesInitial().map((value) => value.definitionId)),
  );
  /* D1: the entry schema (applyEach, below) and D3's buildCustomFieldSubmission
     both read the current catalog off signals — a late-arriving or changed
     catalog re-evaluates without rebuilding the form (AC#2). */
  private readonly customFieldDefinitions = computed(() =>
    this.customFieldGroups().flatMap((group) => group.definitions),
  );
  private readonly customFieldDefinitionsById = computed(
    () =>
      new Map(
        this.customFieldDefinitions().map((definition) => [definition.definitionId, definition]),
      ),
  );
  /* D4: the value every `customFieldValues` field is seeded FROM for the
     current catalog. Feeds both the model seed (below) and D3's
     "differs from seed" comparison in buildCustomFieldSubmission. */
  private readonly customFieldSeed = computed(() =>
    buildCustomFieldCaptureModel(this.customFieldDefinitions(), this.customFieldValuesInitial()),
  );

  // form
  protected readonly model = linkedSignal<
    {
      initial: FixtureCustomFieldParent | null;
      customFieldSeed: Record<string, CustomFieldCaptureValue>;
    },
    {
      id: string | null;
      code: string;
      name: string;
      customFieldValues: Record<string, CustomFieldCaptureValue>;
    }
  >({
    source: () => ({
      initial: this.initial(),
      customFieldSeed: this.customFieldSeed(),
    }),
    computation: (source, previous) => {
      if (previous && previous.source.initial === source.initial) {
        return {
          ...previous.value,
          customFieldValues: mergeCustomFieldCaptureModel(
            previous.value.customFieldValues,
            source.customFieldSeed,
          ),
        };
      }
      const init = source.initial;
      return {
        id: init?.id ?? null,
        code: init?.code ?? '',
        name: init?.name ?? '',
        customFieldValues: source.customFieldSeed,
      };
    },
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    required(path.name);
    maxLength(path.name, 128);
    disabled(path.id, { when: () => this.disableNotI18nFields() });
    disabled(path.code, { when: () => this.disableNotI18nFields() });
    applyEach(
      path.customFieldValues,
      customFieldCaptureEntrySchema(
        this.customFieldDefinitionsById,
        this.customFieldPersistedDefinitionIds,
      ),
    );
    disabled(path.customFieldValues, { when: () => this.disableNotI18nFields() });
  });

  readonly activeTab = signal<string>('main');

  /* add-custom-field-layout (design D6): the runtime split of the ordered
     groups between the "section" groups (rendered under the static fields —
     the first YAML panel when useFormTabs, the "main" panel otherwise) and
     the group-tab groups (each its own panel). */
  protected readonly customFieldSectionGroups = computed(() =>
    this.customFieldGroups().filter((group) => !group.isTab),
  );
  protected readonly customFieldTabGroups = computed(() =>
    this.customFieldGroups().filter((group) => group.isTab === true),
  );
  protected readonly customFieldGroupTabIdsWithErrors = computed(() => {
    const withErrors = this.customFieldTabGroups().filter((group) =>
      customFieldGroupHasErrors(group, this.signalForm.customFieldValues),
    );
    return new Set(withErrors.map((group) => group.groupId));
  });
  /* design D3: with no YAML tabs, every emitted field belongs to the
     synthetic "main" tab. */
  protected readonly mainHasErrors = computed<boolean>(() => {
    const states = [this.signalForm.code(), this.signalForm.name()];
    return (
      states.some((s) => s.invalid() && s.touched()) ||
      this.customFieldSectionGroups().some((group) =>
        customFieldGroupHasErrors(group, this.signalForm.customFieldValues),
      )
    );
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { customFieldValues, ...modelRest } = this.model();
      this.save.emit({
        ...modelRest,
        ...(this.disableNotI18nFields()
          ? {}
          : {
              customFieldValues: buildCustomFieldSubmission(
                this.customFieldDefinitions(),
                customFieldValues,
                this.customFieldSeed(),
              ),
            }),
      } as unknown as FixtureCustomFieldParent);
    });
    const firstErroredTab = this.findFirstTabWithErrors();
    if (firstErroredTab !== null) this.activeTab.set(firstErroredTab);
  }

  private findFirstTabWithErrors(): string | null {
    const tabs: Array<[string, () => boolean]> = [['main', () => this.mainHasErrors()]];
    for (const group of this.customFieldTabGroups()) {
      tabs.push([group.groupId, () => this.customFieldGroupTabIdsWithErrors().has(group.groupId)]);
    }
    return tabs.find(([, has]) => has())?.[0] ?? null;
  }
}
