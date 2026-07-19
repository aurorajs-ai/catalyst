/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DatePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type GapFinderSentimentSnapshot } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sentiment-snapshot-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    DatePicker,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="sentiment-snapshot-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="scope"
          >
            {{ t('gap-finder.sentiment-snapshot.Scope') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.scope">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="scope"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.sentiment-snapshot.Scope.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="MARKET">
                {{ t('gap-finder.sentiment-snapshot.Scope.MARKET') }}
              </hlm-select-item>
              <hlm-select-item value="SECTOR">
                {{ t('gap-finder.sentiment-snapshot.Scope.SECTOR') }}
              </hlm-select-item>
              <hlm-select-item value="ASSET">
                {{ t('gap-finder.sentiment-snapshot.Scope.ASSET') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.scope().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="scopeKey"
          >
            {{ t('gap-finder.sentiment-snapshot.ScopeKey') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="scopeKey"
            aria-required="true"
            [formField]="signalForm.scopeKey"
            hlmInput
          />
          @for (error of signalForm.scopeKey().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="snapshotDate"
          >
            {{ t('gap-finder.sentiment-snapshot.SnapshotDate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.snapshotDate"
            inputId="snapshotDate"
          />
          @for (error of signalForm.snapshotDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="vix"
          >
            {{ t('gap-finder.sentiment-snapshot.Vix') }}
          </label>
          <input
            id="vix"
            type="number"
            [formField]="signalForm.vix"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.vix().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="vixTermRatio"
          >
            {{ t('gap-finder.sentiment-snapshot.VixTermRatio') }}
          </label>
          <input
            id="vixTermRatio"
            type="number"
            [formField]="signalForm.vixTermRatio"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.vixTermRatio().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="putCall"
          >
            {{ t('gap-finder.sentiment-snapshot.PutCall') }}
          </label>
          <input
            id="putCall"
            type="number"
            [formField]="signalForm.putCall"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.putCall().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="aaiiSpread"
          >
            {{ t('gap-finder.sentiment-snapshot.AaiiSpread') }}
          </label>
          <input
            id="aaiiSpread"
            type="number"
            [formField]="signalForm.aaiiSpread"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.aaiiSpread().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="hySpread"
          >
            {{ t('gap-finder.sentiment-snapshot.HySpread') }}
          </label>
          <input
            id="hySpread"
            type="number"
            [formField]="signalForm.hySpread"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.hySpread().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="breadthPctAbove200Ma"
          >
            {{ t('gap-finder.sentiment-snapshot.BreadthPctAbove200Ma') }}
          </label>
          <input
            id="breadthPctAbove200Ma"
            type="number"
            [formField]="signalForm.breadthPctAbove200Ma"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.breadthPctAbove200Ma().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="relStrength3M"
          >
            {{ t('gap-finder.sentiment-snapshot.RelStrength3M') }}
          </label>
          <input
            id="relStrength3M"
            type="number"
            [formField]="signalForm.relStrength3M"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.relStrength3M().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="etfFlows1M"
          >
            {{ t('gap-finder.sentiment-snapshot.EtfFlows1M') }}
          </label>
          <input
            id="etfFlows1M"
            type="number"
            [formField]="signalForm.etfFlows1M"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.etfFlows1M().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="newsSentiment"
          >
            {{ t('gap-finder.sentiment-snapshot.NewsSentiment') }}
          </label>
          <input
            id="newsSentiment"
            type="number"
            [formField]="signalForm.newsSentiment"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.newsSentiment().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="socialBullRatio"
          >
            {{ t('gap-finder.sentiment-snapshot.SocialBullRatio') }}
          </label>
          <input
            id="socialBullRatio"
            type="number"
            [formField]="signalForm.socialBullRatio"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.socialBullRatio().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="mentionVolume"
          >
            {{ t('gap-finder.sentiment-snapshot.MentionVolume') }}
          </label>
          <input
            id="mentionVolume"
            type="number"
            [formField]="signalForm.mentionVolume"
            step="1"
            hlmInput
          />
          @for (error of signalForm.mentionVolume().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="shortInterestPct"
          >
            {{ t('gap-finder.sentiment-snapshot.ShortInterestPct') }}
          </label>
          <input
            id="shortInterestPct"
            type="number"
            [formField]="signalForm.shortInterestPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.shortInterestPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="daysToCover"
          >
            {{ t('gap-finder.sentiment-snapshot.DaysToCover') }}
          </label>
          <input
            id="daysToCover"
            type="number"
            [formField]="signalForm.daysToCover"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.daysToCover().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="ivRank"
          >
            {{ t('gap-finder.sentiment-snapshot.IvRank') }}
          </label>
          <input
            id="ivRank"
            type="number"
            [formField]="signalForm.ivRank"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.ivRank().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="revisionRatio"
          >
            {{ t('gap-finder.sentiment-snapshot.RevisionRatio') }}
          </label>
          <input
            id="revisionRatio"
            type="number"
            [formField]="signalForm.revisionRatio"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.revisionRatio().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="insiderNetBuys"
          >
            {{ t('gap-finder.sentiment-snapshot.InsiderNetBuys') }}
          </label>
          <input
            id="insiderNetBuys"
            type="number"
            [formField]="signalForm.insiderNetBuys"
            step="1"
            hlmInput
          />
          @for (error of signalForm.insiderNetBuys().errors(); track error.kind) {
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
            {{ t('gap-finder.sentiment-snapshot.CompositeScore') }}
          </label>
          <input
            id="compositeScore"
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="percentile1Y"
          >
            {{ t('gap-finder.sentiment-snapshot.Percentile1Y') }}
          </label>
          <input
            id="percentile1Y"
            type="number"
            [formField]="signalForm.percentile1Y"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.percentile1Y().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SentimentSnapshotFormComponent {
  // inputs
  readonly initial = input<GapFinderSentimentSnapshot | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderSentimentSnapshot>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    scope: string | null;
    scopeKey: string;
    snapshotDate: string | null;
    vix: number | null;
    vixTermRatio: number | null;
    putCall: number | null;
    aaiiSpread: number | null;
    hySpread: number | null;
    breadthPctAbove200Ma: number | null;
    relStrength3M: number | null;
    etfFlows1M: number | null;
    newsSentiment: number | null;
    socialBullRatio: number | null;
    mentionVolume: number | null;
    shortInterestPct: number | null;
    daysToCover: number | null;
    ivRank: number | null;
    revisionRatio: number | null;
    insiderNetBuys: number | null;
    compositeScore: number | null;
    percentile1Y: number | null;
    raw: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      scope: init?.scope ?? null,
      scopeKey: init?.scopeKey ?? '',
      snapshotDate: init?.snapshotDate ?? null,
      vix: init?.vix ?? null,
      vixTermRatio: init?.vixTermRatio ?? null,
      putCall: init?.putCall ?? null,
      aaiiSpread: init?.aaiiSpread ?? null,
      hySpread: init?.hySpread ?? null,
      breadthPctAbove200Ma: init?.breadthPctAbove200Ma ?? null,
      relStrength3M: init?.relStrength3M ?? null,
      etfFlows1M: init?.etfFlows1M ?? null,
      newsSentiment: init?.newsSentiment ?? null,
      socialBullRatio: init?.socialBullRatio ?? null,
      mentionVolume: init?.mentionVolume ?? null,
      shortInterestPct: init?.shortInterestPct ?? null,
      daysToCover: init?.daysToCover ?? null,
      ivRank: init?.ivRank ?? null,
      revisionRatio: init?.revisionRatio ?? null,
      insiderNetBuys: init?.insiderNetBuys ?? null,
      compositeScore: init?.compositeScore ?? null,
      percentile1Y: init?.percentile1Y ?? null,
      raw: init?.raw ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.scope);
    required(path.scopeKey);
    maxLength(path.scopeKey, 36);
    required(path.snapshotDate);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderSentimentSnapshot);
    });
  }
}
