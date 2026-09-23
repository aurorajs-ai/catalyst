/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { applyEach, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  buildCustomFieldCaptureModel,
  buildCustomFieldSubmission,
  customFieldCaptureEntrySchema,
  CustomFieldCaptureForm,
  CustomFieldCatalogService,
  mergeCustomFieldCaptureModel,
  ValidationMessagePipe,
  type CustomFieldCaptureValue,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type FixtureCustomFieldChild } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-custom-field-child-form-embed',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    CustomFieldCaptureForm,
  ],
  providers: [provideTranslocoScope('fixture')],
  template: `
    <ng-container *transloco="let t; scope: 'fixture'">
      <form
        id="custom-field-child-form-embed"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <h4 class="col-span-full text-sm font-semibold">
          {{ t('fixture.custom-field-child.Identification') }}
        </h4>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('fixture.custom-field-child.Code') }}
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
            {{ t('fixture.custom-field-child.Name') }}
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
      </form>
      <au-custom-field-capture-form
        [fields]="signalForm.customFieldValues"
        [groups]="customFieldGroups()"
      />
    </ng-container>
  `,
})
export class CustomFieldChildFormEmbedComponent {
  // inputs
  readonly initial = input<FixtureCustomFieldChild | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): same rationale as the
  // standalone form (see __module_name__-form.component.ts.eta) — `mode`
  // stays the ROUTE/presentation mode, `transportMode` is the mode this
  // save actually travels as when the two diverge. Optional and always
  // declared (like `mode`): falls back to `mode()` wherever the caller has
  // nothing different to report.
  readonly transportMode = input<'new' | 'edit'>();
  readonly parentValue = input.required<string>();

  // outputs
  readonly save = output<FixtureCustomFieldChild>();
  readonly cancel = output<void>();

  // custom fields (migrate-custom-field-capture-to-signal-forms, D1-D4)
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('FixtureCustomFieldChild'),
    {
      initialValue: { groups: [] },
    },
  );
  protected readonly customFieldGroups = computed(() =>
    [...this.customFieldCatalog().groups].sort(
      (a, b) => (a.sort ?? Infinity) - (b.sort ?? Infinity),
    ),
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
      initial: FixtureCustomFieldChild | null;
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
    applyEach(
      path.customFieldValues,
      customFieldCaptureEntrySchema(
        this.customFieldDefinitionsById,
        this.customFieldPersistedDefinitionIds,
      ),
    );
  });

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      const { customFieldValues, ...modelRest } = this.model();
      const payload = {
        ...modelRest,
        parentId: this.parentValue(),
        customFieldValues: buildCustomFieldSubmission(
          this.customFieldDefinitions(),
          customFieldValues,
          this.customFieldSeed(),
        ),
      } as unknown as FixtureCustomFieldChild;
      this.save.emit(payload);
    });
  }
}
