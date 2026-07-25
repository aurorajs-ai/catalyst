/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { GridSelectElement, ValidationMessagePipe, type DataTableColumnDef } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type GapFinderCompany, type GapFinderMarketShare } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-market-share-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="market-share-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.market-share.CompanyId') }}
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
            [dialogTitle]="t('gap-finder.market-share.CompanyId')"
          />
          @for (error of signalForm.companyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="peerGroupHash"
          >
            {{ t('gap-finder.market-share.PeerGroupHash') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="peerGroupHash"
            aria-required="true"
            [formField]="signalForm.peerGroupHash"
            hlmInput
          />
          @for (error of signalForm.peerGroupHash().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fiscalYear"
          >
            {{ t('gap-finder.market-share.FiscalYear') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="fiscalYear"
            aria-required="true"
            type="number"
            [formField]="signalForm.fiscalYear"
            step="1"
            hlmInput
          />
          @for (error of signalForm.fiscalYear().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="engineVersion"
          >
            {{ t('gap-finder.market-share.EngineVersion') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="engineVersion"
            aria-required="true"
            [formField]="signalForm.engineVersion"
            hlmInput
          />
          @for (error of signalForm.engineVersion().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-8">
          <label
            hlmLabel
            for="revenueSharePct"
          >
            {{ t('gap-finder.market-share.RevenueSharePct') }}
          </label>
          <input
            id="revenueSharePct"
            type="number"
            [formField]="signalForm.revenueSharePct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.revenueSharePct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class MarketShareFormComponent {
  // inputs
  readonly initial = input<GapFinderMarketShare | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderMarketShare>();
  readonly cancel = output<void>();
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    companyId: string | null;
    peerGroupHash: string;
    fiscalYear: number | null;
    engineVersion: string;
    revenueSharePct: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      companyId: init?.companyId ?? null,
      peerGroupHash: init?.peerGroupHash ?? '',
      fiscalYear: init?.fiscalYear ?? null,
      engineVersion: init?.engineVersion ?? '',
      revenueSharePct: init?.revenueSharePct ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.companyId);
    required(path.peerGroupHash);
    maxLength(path.peerGroupHash, 64);
    required(path.fiscalYear);
    required(path.engineVersion);
    maxLength(path.engineVersion, 16);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderMarketShare);
    });
  }
}
