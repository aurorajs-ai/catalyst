/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import {
  DatePicker,
  GridSelectElement,
  ValidationMessagePipe,
  type DataTableColumnDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type GapFinderCompany, type GapFinderStudy } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-study-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSelectImports,
    DatePicker,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="study-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.study.CompanyId') }}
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
            [dialogTitle]="t('gap-finder.study.CompanyId')"
          />
          @for (error of signalForm.companyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="studyDate"
          >
            {{ t('gap-finder.study.StudyDate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.studyDate"
            inputId="studyDate"
          />
          @for (error of signalForm.studyDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="price"
          >
            {{ t('gap-finder.study.Price') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="price"
            aria-required="true"
            type="number"
            [formField]="signalForm.price"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.price().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="marketCap"
          >
            {{ t('gap-finder.study.MarketCap') }}
          </label>
          <input
            id="marketCap"
            type="number"
            [formField]="signalForm.marketCap"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.marketCap().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="enterpriseValue"
          >
            {{ t('gap-finder.study.EnterpriseValue') }}
          </label>
          <input
            id="enterpriseValue"
            type="number"
            [formField]="signalForm.enterpriseValue"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.enterpriseValue().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="peTtm"
          >
            {{ t('gap-finder.study.PeTtm') }}
          </label>
          <input
            id="peTtm"
            type="number"
            [formField]="signalForm.peTtm"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.peTtm().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="peFwd"
          >
            {{ t('gap-finder.study.PeFwd') }}
          </label>
          <input
            id="peFwd"
            type="number"
            [formField]="signalForm.peFwd"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.peFwd().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="evEbitda"
          >
            {{ t('gap-finder.study.EvEbitda') }}
          </label>
          <input
            id="evEbitda"
            type="number"
            [formField]="signalForm.evEbitda"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.evEbitda().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="evSales"
          >
            {{ t('gap-finder.study.EvSales') }}
          </label>
          <input
            id="evSales"
            type="number"
            [formField]="signalForm.evSales"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.evSales().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="pFcf"
          >
            {{ t('gap-finder.study.PFcf') }}
          </label>
          <input
            id="pFcf"
            type="number"
            [formField]="signalForm.pFcf"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.pFcf().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="peg"
          >
            {{ t('gap-finder.study.Peg') }}
          </label>
          <input
            id="peg"
            type="number"
            [formField]="signalForm.peg"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.peg().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fcfYield"
          >
            {{ t('gap-finder.study.FcfYield') }}
          </label>
          <input
            id="fcfYield"
            type="number"
            [formField]="signalForm.fcfYield"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.fcfYield().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="netDebtEbitda"
          >
            {{ t('gap-finder.study.NetDebtEbitda') }}
          </label>
          <input
            id="netDebtEbitda"
            type="number"
            [formField]="signalForm.netDebtEbitda"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.netDebtEbitda().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="debtEquity"
          >
            {{ t('gap-finder.study.DebtEquity') }}
          </label>
          <input
            id="debtEquity"
            type="number"
            [formField]="signalForm.debtEquity"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.debtEquity().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="interestCoverage"
          >
            {{ t('gap-finder.study.InterestCoverage') }}
          </label>
          <input
            id="interestCoverage"
            type="number"
            [formField]="signalForm.interestCoverage"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.interestCoverage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="peerMedianPeFwd"
          >
            {{ t('gap-finder.study.PeerMedianPeFwd') }}
          </label>
          <input
            id="peerMedianPeFwd"
            type="number"
            [formField]="signalForm.peerMedianPeFwd"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.peerMedianPeFwd().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="peerMedianEvEbitda"
          >
            {{ t('gap-finder.study.PeerMedianEvEbitda') }}
          </label>
          <input
            id="peerMedianEvEbitda"
            type="number"
            [formField]="signalForm.peerMedianEvEbitda"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.peerMedianEvEbitda().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="peerMedianNetDebtEbitda"
          >
            {{ t('gap-finder.study.PeerMedianNetDebtEbitda') }}
          </label>
          <input
            id="peerMedianNetDebtEbitda"
            type="number"
            [formField]="signalForm.peerMedianNetDebtEbitda"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.peerMedianNetDebtEbitda().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="sectorAvgPe"
          >
            {{ t('gap-finder.study.SectorAvgPe') }}
          </label>
          <input
            id="sectorAvgPe"
            type="number"
            [formField]="signalForm.sectorAvgPe"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.sectorAvgPe().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="marketAvgPe"
          >
            {{ t('gap-finder.study.MarketAvgPe') }}
          </label>
          <input
            id="marketAvgPe"
            type="number"
            [formField]="signalForm.marketAvgPe"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.marketAvgPe().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="marketSentimentPct"
          >
            {{ t('gap-finder.study.MarketSentimentPct') }}
          </label>
          <input
            id="marketSentimentPct"
            type="number"
            [formField]="signalForm.marketSentimentPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.marketSentimentPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="sectorSentimentPct"
          >
            {{ t('gap-finder.study.SectorSentimentPct') }}
          </label>
          <input
            id="sectorSentimentPct"
            type="number"
            [formField]="signalForm.sectorSentimentPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.sectorSentimentPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="assetSentimentPct"
          >
            {{ t('gap-finder.study.AssetSentimentPct') }}
          </label>
          <input
            id="assetSentimentPct"
            type="number"
            [formField]="signalForm.assetSentimentPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.assetSentimentPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="sentimentContext"
          >
            {{ t('gap-finder.study.SentimentContext') }}
          </label>
          <textarea
            id="sentimentContext"
            [formField]="signalForm.sentimentContext"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.sentimentContext().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="compositeScore"
          >
            {{ t('gap-finder.study.CompositeScore') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="compositeScore"
            aria-required="true"
            type="number"
            [formField]="signalForm.compositeScore"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.compositeScore().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="verdict"
          >
            {{ t('gap-finder.study.Verdict') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.verdict">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="verdict"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.study.Verdict.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="HIGHLY_OVERVALUED">
                {{ t('gap-finder.study.Verdict.HIGHLY_OVERVALUED') }}
              </hlm-select-item>
              <hlm-select-item value="OVERVALUED">
                {{ t('gap-finder.study.Verdict.OVERVALUED') }}
              </hlm-select-item>
              <hlm-select-item value="FAIRLY_VALUED">
                {{ t('gap-finder.study.Verdict.FAIRLY_VALUED') }}
              </hlm-select-item>
              <hlm-select-item value="UNDERVALUED">
                {{ t('gap-finder.study.Verdict.UNDERVALUED') }}
              </hlm-select-item>
              <hlm-select-item value="HIGHLY_UNDERVALUED">
                {{ t('gap-finder.study.Verdict.HIGHLY_UNDERVALUED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.verdict().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fairValueLow"
          >
            {{ t('gap-finder.study.FairValueLow') }}
          </label>
          <input
            id="fairValueLow"
            type="number"
            [formField]="signalForm.fairValueLow"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.fairValueLow().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fairValueBase"
          >
            {{ t('gap-finder.study.FairValueBase') }}
          </label>
          <input
            id="fairValueBase"
            type="number"
            [formField]="signalForm.fairValueBase"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.fairValueBase().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fairValueHigh"
          >
            {{ t('gap-finder.study.FairValueHigh') }}
          </label>
          <input
            id="fairValueHigh"
            type="number"
            [formField]="signalForm.fairValueHigh"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.fairValueHigh().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="upsideBasePct"
          >
            {{ t('gap-finder.study.UpsideBasePct') }}
          </label>
          <input
            id="upsideBasePct"
            type="number"
            [formField]="signalForm.upsideBasePct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.upsideBasePct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="thesisSummary"
          >
            {{ t('gap-finder.study.ThesisSummary') }}
          </label>
          <textarea
            id="thesisSummary"
            [formField]="signalForm.thesisSummary"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.thesisSummary().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="sectorOutlook"
          >
            {{ t('gap-finder.study.SectorOutlook') }}
          </label>
          <textarea
            id="sectorOutlook"
            [formField]="signalForm.sectorOutlook"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.sectorOutlook().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class StudyFormComponent {
  // inputs
  readonly initial = input<GapFinderStudy | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderStudy>();
  readonly cancel = output<void>();
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    companyId: string | null;
    studyDate: string | null;
    price: number | null;
    marketCap: number | null;
    enterpriseValue: number | null;
    peTtm: number | null;
    peFwd: number | null;
    evEbitda: number | null;
    evSales: number | null;
    pFcf: number | null;
    peg: number | null;
    fcfYield: number | null;
    netDebtEbitda: number | null;
    debtEquity: number | null;
    interestCoverage: number | null;
    peerMedianPeFwd: number | null;
    peerMedianEvEbitda: number | null;
    peerMedianNetDebtEbitda: number | null;
    sectorAvgPe: number | null;
    marketAvgPe: number | null;
    marketSentimentPct: number | null;
    sectorSentimentPct: number | null;
    assetSentimentPct: number | null;
    sentimentContext: string;
    compositeScore: number | null;
    verdict: string | null;
    fairValueLow: number | null;
    fairValueBase: number | null;
    fairValueHigh: number | null;
    upsideBasePct: number | null;
    thesisSummary: string;
    sectorOutlook: string;
    fullReport: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      companyId: init?.companyId ?? null,
      studyDate: init?.studyDate ?? null,
      price: init?.price ?? null,
      marketCap: init?.marketCap ?? null,
      enterpriseValue: init?.enterpriseValue ?? null,
      peTtm: init?.peTtm ?? null,
      peFwd: init?.peFwd ?? null,
      evEbitda: init?.evEbitda ?? null,
      evSales: init?.evSales ?? null,
      pFcf: init?.pFcf ?? null,
      peg: init?.peg ?? null,
      fcfYield: init?.fcfYield ?? null,
      netDebtEbitda: init?.netDebtEbitda ?? null,
      debtEquity: init?.debtEquity ?? null,
      interestCoverage: init?.interestCoverage ?? null,
      peerMedianPeFwd: init?.peerMedianPeFwd ?? null,
      peerMedianEvEbitda: init?.peerMedianEvEbitda ?? null,
      peerMedianNetDebtEbitda: init?.peerMedianNetDebtEbitda ?? null,
      sectorAvgPe: init?.sectorAvgPe ?? null,
      marketAvgPe: init?.marketAvgPe ?? null,
      marketSentimentPct: init?.marketSentimentPct ?? null,
      sectorSentimentPct: init?.sectorSentimentPct ?? null,
      assetSentimentPct: init?.assetSentimentPct ?? null,
      sentimentContext: init?.sentimentContext ?? '',
      compositeScore: init?.compositeScore ?? null,
      verdict: init?.verdict ?? null,
      fairValueLow: init?.fairValueLow ?? null,
      fairValueBase: init?.fairValueBase ?? null,
      fairValueHigh: init?.fairValueHigh ?? null,
      upsideBasePct: init?.upsideBasePct ?? null,
      thesisSummary: init?.thesisSummary ?? '',
      sectorOutlook: init?.sectorOutlook ?? '',
      fullReport: init?.fullReport ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.companyId);
    required(path.studyDate);
    required(path.price);
    required(path.compositeScore);
    required(path.verdict);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderStudy);
    });
  }
}
