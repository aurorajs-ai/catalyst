import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { queryGet } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCheckCircle2,
  lucideCircleHelp,
  lucideClock,
  lucideTriangleAlert,
} from '@ng-icons/lucide';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { ProductionPlanningProductionOrderPositionEventTypeStopEnum as TypeStop } from '@src/src/app/aurora.types';
import { getQuery as getIssueTypesQuery } from '../../issue-type';
import {
  buildFinishEventResult,
  deriveFinishEventDialogVisibility,
  OTHER_ISSUE_TYPE_ID,
  type FinishEventDialogResult,
} from './finish-event-dialog.derive';

interface IssueTypeOption {
  id: string;
  name: string;
}

/**
 * Second (always shown) step of `finish-event-flow`: 4 glove-friendly reason
 * buttons (`typeStop`), with a conditional issue-type select + observations
 * textarea enforcing BR-PROD-EVENT-001 client-side.
 */
@Component({
  selector: 'production-planning-finish-event-dialog',
  providers: [
    provideTranslocoScope('production-planning'),
    provideIcons({ lucideCheckCircle2, lucideClock, lucideTriangleAlert, lucideCircleHelp }),
  ],
  imports: [
    FormsModule,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmDialogImports,
    HlmNativeSelectImports,
    HlmTextareaImports,
  ],
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      class="flex flex-col gap-4"
    >
      <div hlmDialogHeader>
        <h3
          class="text-lg font-semibold"
          hlmDialogTitle
        >
          {{ t('production-planning.shared.FinishEventDialogTitle') }}
        </h3>
        <p hlmDialogDescription>{{ t('production-planning.shared.SelectReason') }}</p>
      </div>

      <div class="grid grid-cols-1 gap-2">
        <button
          class="h-14 justify-start text-base"
          [variant]="typeStop() === typeStopEnum.PROCESS_COMPLETED ? 'default' : 'outline'"
          hlmBtn
          (click)="selectTypeStop(typeStopEnum.PROCESS_COMPLETED)"
        >
          <ng-icon
            name="lucideCheckCircle2"
            class="mr-2"
          />
          {{ t('production-planning.shared.ProcessCompleted') }}
        </button>
        <button
          class="h-14 justify-start text-base"
          [variant]="typeStop() === typeStopEnum.WORK_STOP ? 'default' : 'outline'"
          hlmBtn
          (click)="selectTypeStop(typeStopEnum.WORK_STOP)"
        >
          <ng-icon
            name="lucideClock"
            class="mr-2"
          />
          {{ t('production-planning.shared.WorkStop') }}
        </button>
        <button
          class="h-14 justify-start text-base"
          [variant]="typeStop() === typeStopEnum.ISSUE ? 'destructive' : 'outline'"
          hlmBtn
          (click)="selectTypeStop(typeStopEnum.ISSUE)"
        >
          <ng-icon
            name="lucideTriangleAlert"
            class="mr-2"
          />
          {{ t('production-planning.shared.Issue') }}
        </button>
        <button
          class="h-14 justify-start text-base"
          [variant]="typeStop() === typeStopEnum.OTHER ? 'secondary' : 'outline'"
          hlmBtn
          (click)="selectTypeStop(typeStopEnum.OTHER)"
        >
          <ng-icon
            name="lucideCircleHelp"
            class="mr-2"
          />
          {{ t('production-planning.shared.Other') }}
        </button>
      </div>

      @if (visibility().showIssueTypeSelector) {
        <select
          class="h-11"
          [ngModel]="selectedIssueTypeId()"
          hlmNativeSelect
          (ngModelChange)="selectIssueType($event)"
        >
          <option
            value=""
            disabled
          >
            {{ t('production-planning.shared.SelectIssueType') }}
          </option>
          @for (issueType of issueTypes(); track issueType.id) {
            <option [value]="issueType.id">{{ issueType.name }}</option>
          }
          <option [value]="otherIssueTypeId">
            {{ t('production-planning.shared.OtherReason') }}
          </option>
        </select>
      }

      @if (visibility().showObservations) {
        <textarea
          class="min-h-24"
          [ngModel]="observations()"
          [placeholder]="t('production-planning.shared.ObservationsPlaceholder')"
          rows="3"
          hlmTextarea
          (ngModelChange)="observations.set($event)"
        ></textarea>
      }

      <div
        class="mt-2 flex gap-2"
        hlmDialogFooter
      >
        <button
          class="h-12 flex-1"
          hlmBtn
          variant="outline"
          (click)="cancel()"
        >
          {{ t('Cancel') }}
        </button>
        <button
          class="h-12 flex-1"
          [disabled]="!canConfirm()"
          hlmBtn
          (click)="confirm()"
        >
          {{ t('Confirm') }}
        </button>
      </div>
    </div>
  `,
})
export class FinishEventDialog implements OnInit {
  private readonly dialogRef = inject(BrnDialogRef<FinishEventDialogResult | undefined>);

  protected readonly typeStopEnum = TypeStop;
  protected readonly otherIssueTypeId = OTHER_ISSUE_TYPE_ID;

  protected readonly typeStop = signal<TypeStop | null>(null);
  protected readonly selectedIssueTypeId = signal<string | null>(null);
  protected readonly observations = signal('');
  protected readonly issueTypes = signal<IssueTypeOption[]>([]);

  protected readonly visibility = () =>
    deriveFinishEventDialogVisibility(this.typeStop(), this.selectedIssueTypeId());

  ngOnInit(): void {
    queryGet(getIssueTypesQuery, 'objects').subscribe((issueTypes) =>
      this.issueTypes.set(issueTypes.filter((issueType) => issueType != null) as IssueTypeOption[]),
    );
  }

  protected selectTypeStop(typeStop: TypeStop): void {
    this.typeStop.set(typeStop);
    this.selectedIssueTypeId.set(null);
    this.observations.set('');
  }

  protected selectIssueType(issueTypeId: string): void {
    this.selectedIssueTypeId.set(issueTypeId);
    this.observations.set('');
  }

  protected canConfirm(): boolean {
    return (
      buildFinishEventResult(this.typeStop(), this.selectedIssueTypeId(), this.observations()) !==
      null
    );
  }

  protected confirm(): void {
    const result = buildFinishEventResult(
      this.typeStop(),
      this.selectedIssueTypeId(),
      this.observations(),
    );
    if (!result) return;
    this.dialogRef.close(result);
  }

  protected cancel(): void {
    this.dialogRef.close(undefined);
  }
}
