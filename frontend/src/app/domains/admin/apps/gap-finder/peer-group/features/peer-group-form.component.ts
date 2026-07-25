/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { GridSelectElement, ValidationMessagePipe, type DataTableColumnDef } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type GapFinderCompany, type GapFinderPeerGroup } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-peer-group-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
    HlmSelectImports,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="peer-group-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.peer-group.CompanyId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <aurora-grid-select-element
            aria-required="true"
            [inputId]="'companyId'"
            [formField]="signalForm.companyId"
            [options]="companyOptions()"
            [columns]="companyColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.peer-group.CompanyId')"
          />
          @for (error of signalForm.companyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="peerCompanyId"
          >
            {{ t('gap-finder.peer-group.PeerCompanyId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <aurora-grid-select-element
            aria-required="true"
            [inputId]="'peerCompanyId'"
            [formField]="signalForm.peerCompanyId"
            [options]="peerCompanyOptions()"
            [columns]="peerCompanyColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.peer-group.PeerCompanyId')"
          />
          @for (error of signalForm.peerCompanyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="source"
          >
            {{ t('gap-finder.peer-group.Source') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.source">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="source"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.peer-group.Source.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="FMP_STOCK_PEERS">
                {{ t('gap-finder.peer-group.Source.FMP_STOCK_PEERS') }}
              </hlm-select-item>
              <hlm-select-item value="MANUAL">
                {{ t('gap-finder.peer-group.Source.MANUAL') }}
              </hlm-select-item>
              <hlm-select-item value="AI_RESEARCH">
                {{ t('gap-finder.peer-group.Source.AI_RESEARCH') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.source().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('gap-finder.peer-group.IsActive') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="curationReason"
          >
            {{ t('gap-finder.peer-group.CurationReason') }}
          </label>
          <input
            id="curationReason"
            [formField]="signalForm.curationReason"
            hlmInput
          />
          @for (error of signalForm.curationReason().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PeerGroupFormComponent {
  // inputs
  readonly initial = input<GapFinderPeerGroup | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderPeerGroup>();
  readonly cancel = output<void>();
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);
  readonly peerCompanyOptions = input<GapFinderCompany[]>([]);
  readonly peerCompanyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    companyId: string | null;
    peerCompanyId: string | null;
    source: string | null;
    isActive: boolean;
    curationReason: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      companyId: init?.companyId ?? null,
      peerCompanyId: init?.peerCompanyId ?? null,
      source: init?.source ?? null,
      isActive: init?.isActive ?? false,
      curationReason: init?.curationReason ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.companyId);
    required(path.peerCompanyId);
    required(path.source);
    maxLength(path.curationReason, 500);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderPeerGroup);
    });
  }
}
