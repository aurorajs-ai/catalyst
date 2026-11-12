import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideScale } from '@ng-icons/lucide';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { KilogramsInputDirective } from '../directives/kilograms-input.directive';

/**
 * First step of `finish-event-flow` when `process.isWeightRequired`. Opened
 * via `HlmDialogService.open(WeightInputDialog)`; resolves to the weight in
 * GRAMS (via `auKilogramsInput`) or `undefined` on cancel.
 */
@Component({
  selector: 'production-planning-weight-input-dialog',
  providers: [provideTranslocoScope('production-planning'), provideIcons({ lucideScale })],
  imports: [
    FormsModule,
    TranslocoDirective,
    HlmButtonImports,
    NgIcon,
    HlmDialogImports,
    HlmInputImports,
    KilogramsInputDirective,
  ],
  template: `
    <div *transloco="let t; scope: 'production-planning'">
      <div hlmDialogHeader>
        <h3
          class="flex items-center gap-2 text-lg font-semibold"
          hlmDialogTitle
        >
          <ng-icon
            name="lucideScale"
            aria-hidden="true"
          />
          {{ t('production-planning.shared.WeightDialogTitle') }}
        </h3>
        <p hlmDialogDescription>{{ t('production-planning.shared.WeightDialogDescription') }}</p>
      </div>

      <div class="py-2">
        <div class="relative">
          <input
            type="number"
            class="h-14 pr-14 text-lg"
            [attr.aria-label]="t('production-planning.shared.WeightDialogTitle')"
            [ngModel]="weightGrams()"
            [placeholder]="'0,000'"
            min="0"
            step="0.001"
            hlmInput
            auKilogramsInput
            (ngModelChange)="weightGrams.set($event)"
          />
          <span
            aria-hidden="true"
            class="text-foreground pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-lg font-semibold"
          >
            kg
          </span>
        </div>
      </div>

      <div
        class="mt-2 flex flex-row gap-2"
        hlmDialogFooter
      >
        <button
          class="h-14 flex-1 text-lg md:h-12 md:text-sm"
          hlmBtn
          variant="outline"
          (click)="cancel()"
        >
          {{ t('Cancel') }}
        </button>
        <button
          class="h-14 flex-1 text-lg md:h-12 md:text-sm"
          [disabled]="!isValid()"
          hlmBtn
          (click)="confirm()"
        >
          {{ t('production-planning.shared.Continue') }}
        </button>
      </div>
    </div>
  `,
})
export class WeightInputDialog {
  private readonly dialogRef = inject(BrnDialogRef<number | undefined>);

  protected readonly weightGrams = signal<number | null>(null);

  protected isValid(): boolean {
    const value = this.weightGrams();
    return value != null && value > 0;
  }

  protected confirm(): void {
    if (!this.isValid()) return;
    this.dialogRef.close(this.weightGrams() ?? undefined);
  }

  protected cancel(): void {
    this.dialogRef.close(undefined);
  }
}
