/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DatePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideInfo } from '@ng-icons/lucide';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { type SapIntegrationSapPullSource } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sap-pull-source-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    DatePicker,
    HlmTooltipImports,
    NgIcon,
  ],
  providers: [provideTranslocoScope('sap-integration'), provideIcons({ lucideInfo })],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <form
        id="sap-pull-source-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.BusinessObjectCode') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #businessObjectCodeHelp>
              {{ t('sap-integration.sap-pull-source.BusinessObjectCodeHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.BusinessObjectCodeExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.BusinessObjectCodeHint')"
              [hlmTooltip]="businessObjectCodeHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="businessObjectCode"
            aria-required="true"
            [formField]="signalForm.businessObjectCode"
            hlmInput
          />
          @for (error of signalForm.businessObjectCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.Service') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #serviceHelp>
              {{ t('sap-integration.sap-pull-source.ServiceHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.ServiceExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.ServiceHint')"
              [hlmTooltip]="serviceHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="service"
            aria-required="true"
            [formField]="signalForm.service"
            hlmInput
          />
          @for (error of signalForm.service().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.EntitySet') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #entitySetHelp>
              {{ t('sap-integration.sap-pull-source.EntitySetHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.EntitySetExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.EntitySetHint')"
              [hlmTooltip]="entitySetHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="entitySet"
            aria-required="true"
            [formField]="signalForm.entitySet"
            hlmInput
          />
          @for (error of signalForm.entitySet().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.KeyField') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #keyFieldHelp>
              {{ t('sap-integration.sap-pull-source.KeyFieldHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.KeyFieldExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.KeyFieldHint')"
              [hlmTooltip]="keyFieldHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="keyField"
            aria-required="true"
            [formField]="signalForm.keyField"
            hlmInput
          />
          @for (error of signalForm.keyField().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.Expand') }}
            </label>
            <ng-template #expandHelp>
              {{ t('sap-integration.sap-pull-source.ExpandHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.ExpandExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.ExpandHint')"
              [hlmTooltip]="expandHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="expand"
            [formField]="signalForm.expand"
            hlmInput
          />
          @for (error of signalForm.expand().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.Select') }}
            </label>
            <ng-template #selectHelp>
              {{ t('sap-integration.sap-pull-source.SelectHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.SelectExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.SelectHint')"
              [hlmTooltip]="selectHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="select"
            [formField]="signalForm.select"
            hlmInput
          />
          @for (error of signalForm.select().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.CreationDateField') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #creationDateFieldHelp>
              {{ t('sap-integration.sap-pull-source.CreationDateFieldHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.CreationDateFieldExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.CreationDateFieldHint')"
              [hlmTooltip]="creationDateFieldHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="creationDateField"
            aria-required="true"
            [formField]="signalForm.creationDateField"
            hlmInput
          />
          @for (error of signalForm.creationDateField().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.CreationTimeField') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #creationTimeFieldHelp>
              {{ t('sap-integration.sap-pull-source.CreationTimeFieldHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.CreationTimeFieldExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.CreationTimeFieldHint')"
              [hlmTooltip]="creationTimeFieldHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="creationTimeField"
            aria-required="true"
            [formField]="signalForm.creationTimeField"
            hlmInput
          />
          @for (error of signalForm.creationTimeField().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.ChangeDateField') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #changeDateFieldHelp>
              {{ t('sap-integration.sap-pull-source.ChangeDateFieldHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.ChangeDateFieldExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.ChangeDateFieldHint')"
              [hlmTooltip]="changeDateFieldHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="changeDateField"
            aria-required="true"
            [formField]="signalForm.changeDateField"
            hlmInput
          />
          @for (error of signalForm.changeDateField().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.ChangeTimeField') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #changeTimeFieldHelp>
              {{ t('sap-integration.sap-pull-source.ChangeTimeFieldHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.ChangeTimeFieldExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.ChangeTimeFieldHint')"
              [hlmTooltip]="changeTimeFieldHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="changeTimeField"
            aria-required="true"
            [formField]="signalForm.changeTimeField"
            hlmInput
          />
          @for (error of signalForm.changeTimeField().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.PageSize') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #pageSizeHelp>
              {{ t('sap-integration.sap-pull-source.PageSizeHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.PageSizeExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.PageSizeHint')"
              [hlmTooltip]="pageSizeHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="pageSize"
            aria-required="true"
            type="number"
            [formField]="signalForm.pageSize"
            step="1"
            hlmInput
          />
          @for (error of signalForm.pageSize().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.IntervalMinutes') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #intervalMinutesHelp>
              {{ t('sap-integration.sap-pull-source.IntervalMinutesHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.IntervalMinutesExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.IntervalMinutesHint')"
              [hlmTooltip]="intervalMinutesHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="intervalMinutes"
            aria-required="true"
            type="number"
            [formField]="signalForm.intervalMinutes"
            step="1"
            hlmInput
          />
          @for (error of signalForm.intervalMinutes().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.OverlapSeconds') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #overlapSecondsHelp>
              {{ t('sap-integration.sap-pull-source.OverlapSecondsHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.OverlapSecondsExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.OverlapSecondsHint')"
              [hlmTooltip]="overlapSecondsHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="overlapSeconds"
            aria-required="true"
            type="number"
            [formField]="signalForm.overlapSeconds"
            step="1"
            hlmInput
          />
          @for (error of signalForm.overlapSeconds().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.MaxAttempts') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #maxAttemptsHelp>
              {{ t('sap-integration.sap-pull-source.MaxAttemptsHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.MaxAttemptsExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.MaxAttemptsHint')"
              [hlmTooltip]="maxAttemptsHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="maxAttempts"
            aria-required="true"
            type="number"
            [formField]="signalForm.maxAttempts"
            step="1"
            hlmInput
          />
          @for (error of signalForm.maxAttempts().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.RetentionDays') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <ng-template #retentionDaysHelp>
              {{ t('sap-integration.sap-pull-source.RetentionDaysHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.RetentionDaysExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.RetentionDaysHint')"
              [hlmTooltip]="retentionDaysHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="retentionDays"
            aria-required="true"
            type="number"
            [formField]="signalForm.retentionDays"
            step="1"
            hlmInput
          />
          @for (error of signalForm.retentionDays().errors(); track error.kind) {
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
          <div class="flex items-center gap-1">
            <label
              class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
              hlmFieldLabel
            >
              <hlm-switch
                class="mr-2"
                [formField]="signalForm.isActive"
                inputId="isActive"
              />
              {{ t('sap-integration.sap-pull-source.IsActive') }}
            </label>
            <ng-template #isActiveHelp>
              {{ t('sap-integration.sap-pull-source.IsActiveHint') }}
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.IsActiveHint')"
              [hlmTooltip]="isActiveHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.WatermarkDate') }}
            </label>
            <ng-template #watermarkDateHelp>
              {{ t('sap-integration.sap-pull-source.WatermarkDateHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.WatermarkDateExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.WatermarkDateHint')"
              [hlmTooltip]="watermarkDateHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <au-date-picker
            [formField]="signalForm.watermarkDate"
            inputId="watermarkDate"
          />
          @for (error of signalForm.watermarkDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.WatermarkTime') }}
            </label>
            <ng-template #watermarkTimeHelp>
              {{ t('sap-integration.sap-pull-source.WatermarkTimeHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.WatermarkTimeExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.WatermarkTimeHint')"
              [hlmTooltip]="watermarkTimeHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="watermarkTime"
            [formField]="signalForm.watermarkTime"
            hlmInput
          />
          @for (error of signalForm.watermarkTime().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.CreationWatermarkDate') }}
            </label>
            <ng-template #creationWatermarkDateHelp>
              {{ t('sap-integration.sap-pull-source.CreationWatermarkDateHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.CreationWatermarkDateExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.CreationWatermarkDateHint')"
              [hlmTooltip]="creationWatermarkDateHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <au-date-picker
            [formField]="signalForm.creationWatermarkDate"
            inputId="creationWatermarkDate"
          />
          @for (error of signalForm.creationWatermarkDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <div class="flex items-center gap-1">
            <label hlmFieldLabel>
              {{ t('sap-integration.sap-pull-source.CreationWatermarkTime') }}
            </label>
            <ng-template #creationWatermarkTimeHelp>
              {{ t('sap-integration.sap-pull-source.CreationWatermarkTimeHint') }}
              <span class="block">
                {{ t('sap-integration.sap-pull-source.Example') }}:
                {{ t('sap-integration.sap-pull-source.CreationWatermarkTimeExample') }}
              </span>
            </ng-template>
            <span
              tabindex="0"
              role="button"
              class="text-muted-foreground inline-flex cursor-help"
              [attr.aria-label]="t('sap-integration.sap-pull-source.CreationWatermarkTimeHint')"
              [hlmTooltip]="creationWatermarkTimeHelp"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </div>
          <input
            id="creationWatermarkTime"
            [formField]="signalForm.creationWatermarkTime"
            hlmInput
          />
          @for (error of signalForm.creationWatermarkTime().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SapPullSourceFormComponent {
  // inputs
  readonly initial = input<SapIntegrationSapPullSource | null>(null);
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
  readonly save = output<SapIntegrationSapPullSource>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    businessObjectCode: string;
    service: string;
    entitySet: string;
    keyField: string;
    expand: string;
    select: string;
    creationDateField: string;
    creationTimeField: string;
    changeDateField: string;
    changeTimeField: string;
    pageSize: number | null;
    intervalMinutes: number | null;
    overlapSeconds: number | null;
    maxAttempts: number | null;
    retentionDays: number | null;
    isActive: boolean;
    watermarkDate: string | null;
    watermarkTime: string;
    creationWatermarkDate: string | null;
    creationWatermarkTime: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      businessObjectCode: init?.businessObjectCode ?? '',
      service: init?.service ?? '',
      entitySet: init?.entitySet ?? '',
      keyField: init?.keyField ?? '',
      expand: init?.expand ?? '',
      select: init?.select ?? '',
      creationDateField: init?.creationDateField ?? '',
      creationTimeField: init?.creationTimeField ?? '',
      changeDateField: init?.changeDateField ?? '',
      changeTimeField: init?.changeTimeField ?? '',
      pageSize: init?.pageSize ?? 500,
      intervalMinutes: init?.intervalMinutes ?? 15,
      overlapSeconds: init?.overlapSeconds ?? 600,
      maxAttempts: init?.maxAttempts ?? 5,
      retentionDays: init?.retentionDays ?? 30,
      isActive: init?.isActive ?? false,
      watermarkDate: init?.watermarkDate ?? null,
      watermarkTime: init?.watermarkTime ?? '',
      creationWatermarkDate: init?.creationWatermarkDate ?? null,
      creationWatermarkTime: init?.creationWatermarkTime ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.businessObjectCode);
    maxLength(path.businessObjectCode, 64);
    required(path.service);
    maxLength(path.service, 128);
    required(path.entitySet);
    maxLength(path.entitySet, 128);
    required(path.keyField);
    maxLength(path.keyField, 128);
    maxLength(path.expand, 1024);
    maxLength(path.select, 2048);
    required(path.creationDateField);
    maxLength(path.creationDateField, 64);
    required(path.creationTimeField);
    maxLength(path.creationTimeField, 64);
    required(path.changeDateField);
    maxLength(path.changeDateField, 64);
    required(path.changeTimeField);
    maxLength(path.changeTimeField, 64);
    required(path.pageSize);
    required(path.intervalMinutes);
    required(path.overlapSeconds);
    required(path.maxAttempts);
    required(path.retentionDays);
    maxLength(path.watermarkTime, 8);
    maxLength(path.creationWatermarkTime, 8);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as SapIntegrationSapPullSource);
    });
  }
}
