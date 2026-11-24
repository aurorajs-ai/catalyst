/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { Component, effect, input, linkedSignal, output, signal } from '@angular/core';
import { disabled, form, FormField, required, submit } from '@angular/forms/signals';
import { itemLabelOf, StringListImports, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideInfo } from '@ng-icons/lucide';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import {
  type BusinessPartnerPortalExtractionField,
  type BusinessPartnerPortalLegalEntityExtractionField,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-legal-entity-extraction-field-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmTextareaImports,
    HlmSwitchImports,
    HlmSelectImports,
    StringListImports,
    HlmTooltipImports,
    NgIcon,
  ],
  providers: [provideTranslocoScope('business-partner-portal'), provideIcons({ lucideInfo })],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="legal-entity-extraction-field-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity-extraction-field.ExtractionFieldId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.extractionFieldId"
            [itemToString]="extractionFieldItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="extractionFieldId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of extractionFieldOptions(); track option.id) {
                <hlm-select-item [value]="option.id">
                  {{ option.code }} ({{ option.scope }}, {{ option.origin }})
                </hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.extractionFieldId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <!-- No 'for' on the label: hlm-switch registers the BrnLabelable that BrnLabel
               reads for [attr.for], and the label also wraps the switch so BrnSwitch finds
               it via closest(label). A static 'for' would WIN over that binding and could
               then disagree with the id the switch really renders. -->
          <!-- has-data-checked:bg-transparent cancels the tint that HlmFieldLabel paints
               when a checkable control inside it is on. Spartan means that as a card
               affordance; a switch row does not want it. Neutralized here instead of in
               the vendored directive, so a Spartan update cannot silently bring it back. -->
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isRequired"
              inputId="isRequired"
            />
            {{ t('business-partner-portal.legal-entity-extraction-field.IsRequired') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.legal-entity-extraction-field.Context') }}
            </label>
            <ng-template #contextHelp>
              {{ t('business-partner-portal.legal-entity-extraction-field.ContextHint') }}
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="
                t('business-partner-portal.legal-entity-extraction-field.ContextHint')
              "
              [hlmTooltip]="contextHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <textarea
            id="context"
            [formField]="signalForm.context"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.context().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity-extraction-field.AdmittedValues') }}
          </label>
          <au-string-list
            [formField]="signalForm.admittedValues"
            [label]="t('business-partner-portal.legal-entity-extraction-field.AdmittedValues')"
            [validator]="
              (value) => (value.length > 128 ? t('StringList.EntryTooLong', { max: 128 }) : null)
            "
            [translations]="{
              emptyList: t('StringList.EmptyList'),
              add: t('StringList.Add'),
              view: t('StringList.View'),
              description: t('StringList.Description'),
              descriptionBulk: t('StringList.DescriptionBulk'),
              searchPlaceholder: t('StringList.SearchPlaceholder'),
              clearSearch: t('StringList.ClearSearch'),
              bulkAdd: t('StringList.BulkAdd'),
              bulkPlaceholder: t('StringList.BulkPlaceholder'),
              bulkHint: t('StringList.BulkHint'),
              back: t('StringList.Back'),
              noMatches: t('StringList.NoMatches'),
              inlineHint: t('StringList.InlineHint'),
              show: t('StringList.Show'),
              newBadge: t('StringList.NewBadge'),
              remove: t('StringList.Remove'),
              undo: t('StringList.Undo'),
              restoreRemoved: t('StringList.RestoreRemoved'),
              allDuplicates: t('StringList.AllDuplicates'),
              noChanges: t('StringList.NoChanges'),
              reordered: t('StringList.Reordered'),
              cancel: t('StringList.Cancel'),
              apply: t('StringList.Apply'),
              previewMore: (n) => t('StringList.PreviewMore', { n: n }),
              bulkExisting: (n) => t('StringList.BulkExisting', { n: n }),
              addCount: (n) => t('StringList.AddCount', { n: n }),
              addMany: (n) => t('StringList.AddMany', { n: n }),
              itemsInList: (n) =>
                n === 1
                  ? t('StringList.ItemsInListOne', { n: n })
                  : t('StringList.ItemsInListOther', { n: n }),
              bulkDetected: (n) =>
                n === 1
                  ? t('StringList.BulkDetectedOne', { n: n })
                  : t('StringList.BulkDetectedOther', { n: n }),
              itemCount: (n) =>
                n === 1
                  ? t('StringList.ItemCountOne', { n: n })
                  : t('StringList.ItemCountOther', { n: n }),
              added: (n) =>
                n === 1 ? t('StringList.AddedOne', { n: n }) : t('StringList.AddedOther', { n: n }),
              duplicatesIgnored: (n) =>
                n === 1
                  ? t('StringList.DuplicatesIgnoredOne', { n: n })
                  : t('StringList.DuplicatesIgnoredOther', { n: n }),
              invalidIgnored: (n) =>
                n === 1
                  ? t('StringList.InvalidIgnoredOne', { n: n })
                  : t('StringList.InvalidIgnoredOther', { n: n }),
              addedCount: (n) =>
                n === 1
                  ? t('StringList.AddedCountOne', { n: n })
                  : t('StringList.AddedCountOther', { n: n }),
              removedCount: (n) =>
                n === 1
                  ? t('StringList.RemovedCountOne', { n: n })
                  : t('StringList.RemovedCountOther', { n: n }),
              addValue: (value) => t('StringList.AddValue', { value: value }),
              removedValue: (value) => t('StringList.RemovedValue', { value: value }),
              duplicate: (value) => t('StringList.Duplicate', { value: value }),
              reorder: (value) => t('StringList.Reorder', { value: value }),
              matchCount: (matches, total) =>
                matches === 1
                  ? t('StringList.MatchCountOne', { matches: matches, total: total })
                  : t('StringList.MatchCountOther', { matches: matches, total: total }),
              moved: (position, total) =>
                t('StringList.Moved', { position: position, total: total }),
            }"
            inputId="admittedValues"
            mode="dialog"
          />
          @for (error of signalForm.admittedValues().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class LegalEntityExtractionFieldFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalLegalEntityExtractionField | null>(null);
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

  // outputs
  readonly save = output<BusinessPartnerPortalLegalEntityExtractionField>();
  readonly cancel = output<void>();
  readonly extractionFieldOptions = input<BusinessPartnerPortalExtractionField[]>([]);

  protected readonly extractionFieldItemToString = itemLabelOf(
    this.extractionFieldOptions,
    '{code} ({scope}, {origin})',
  );

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    legalEntityId: string | null;
    extractionFieldId: string | null;
    isRequired: boolean;
    context: string;
    admittedValues: string[];
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      legalEntityId: init?.legalEntityId ?? null,
      extractionFieldId: init?.extractionFieldId ?? null,
      isRequired: init?.isRequired ?? false,
      context: init?.context ?? '',
      admittedValues: init?.admittedValues ?? [],
    };
  });

  // disabled()'s `when` must not read the required `mode` input: the shell's
  // Save button reads `signalForm().invalid()` before this component's inputs
  // are bound, and that read throws NG0950. An effect runs after the binding.
  private readonly createOnlyEditTransport = signal(false);
  private readonly syncCreateOnlyEditTransport = effect(() => {
    this.createOnlyEditTransport.set((this.transportMode() ?? this.mode()) === 'edit');
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.extractionFieldId);
    disabled(path.legalEntityId, { when: () => this.createOnlyEditTransport() });
    disabled(path.extractionFieldId, { when: () => this.createOnlyEditTransport() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { legalEntityId, extractionFieldId, ...createOnlyRest } = this.model();
      this.save.emit(
        ((this.transportMode() ?? this.mode()) === 'edit'
          ? createOnlyRest
          : this.model()) as unknown as BusinessPartnerPortalLegalEntityExtractionField,
      );
    });
  }
}
