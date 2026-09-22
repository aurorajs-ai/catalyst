/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-parent.aurora.yaml
 */
import { Component, computed, inject, input, linkedSignal, output, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { disabled, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { CustomFieldCaptureForm, CustomFieldCatalogService, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type FixtureCustomFieldParent } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-custom-field-parent-form',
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
        id="custom-field-parent-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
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
      </form>
      <fieldset [disabled]="disableNotI18nFields()">
        <au-custom-field-capture-form
          #customFields
          [groups]="customFieldGroups()"
          [values]="customFieldValuesInitial()"
        />
      </fieldset>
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

  // custom fields (complete-custom-fields-capability, group 2, task 2.2)
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('FixtureCustomFieldParent'),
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
  // may be null, not only the list itself — but `<au-custom-field-capture-
  // form>`'s `values` input requires non-null elements.
  protected readonly customFieldValuesInitial = computed(() =>
    (this.initial()?.customFieldValues ?? []).filter(
      (value): value is NonNullable<typeof value> => value != null,
    ),
  );
  private readonly customFields = viewChild(CustomFieldCaptureForm);
  // Public: the generated detail shell (view-frame.eta / dialog-frame.eta)
  // gates its Save button on these through an external `#form` viewChild.
  readonly customFieldsValid = computed(() => this.customFields()?.valid() ?? true);
  readonly customFieldsDirty = computed(() => this.customFields()?.dirty() ?? false);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    name: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      name: init?.name ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    required(path.name);
    maxLength(path.name, 128);
    disabled(path.id, { when: () => this.disableNotI18nFields() });
    disabled(path.code, { when: () => this.disableNotI18nFields() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit({
        ...this.model(),
        ...(this.disableNotI18nFields()
          ? {}
          : { customFieldValues: this.customFields()?.submissionValues() ?? [] }),
      } as unknown as FixtureCustomFieldParent);
    });
  }
}
