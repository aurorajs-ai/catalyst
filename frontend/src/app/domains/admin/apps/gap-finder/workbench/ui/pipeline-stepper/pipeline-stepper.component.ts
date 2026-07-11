/**
 * `PipelineStepper` — the right card of V2 "Lanzar estudio" (design D4/D8). Renders the 6
 * design-fixed steps from a pre-derived `StepperState` (`launch-stepper.derive.ts` — the ONLY
 * place that maps backend `currentStep`/`status` onto these 6 visual rows). DUMB by design: no
 * polling, no data-access — the page owns the poll subscription and passes the derived state in.
 *
 * Future-capability steps (Sentimiento, Informe) render with a dedicated visual treatment (muted,
 * a "capacidad futura" badge) — never a spinner or a checkmark implying work happened (FR-18).
 */
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircle,
  lucideCircleCheck,
  lucideCircleDashed,
  lucideCircleX,
  lucideLoaderCircle,
} from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import type { StepId, StepperState } from '../../data-access/launch.types';

interface RenderedStep {
  readonly id: StepId;
  readonly label: string;
  readonly state: StepperState['steps'][number]['state'];
}

const DEFAULT_STEP_LABELS: Record<StepId, string> = {
  fundamentals: 'Datos fundamentales',
  peers: 'Universo de peers',
  valuation: 'Modelo de valoración',
  sentiment: 'Sentimiento',
  report: 'Informe',
  quality: 'Control de calidad',
};

@Component({
  selector: 'au-pipeline-stepper',
  imports: [RouterLink, NgIcon, HlmBadgeImports, HlmButtonImports, HlmProgressImports],
  providers: [
    provideIcons({
      lucideCircleCheck,
      lucideLoaderCircle,
      lucideCircleX,
      lucideCircleDashed,
      lucideCircle,
    }),
  ],
  host: { class: 'block' },
  template: `
    <div class="flex flex-col gap-4">
      <hlm-progress [value]="state().progressPct">
        <hlm-progress-indicator />
      </hlm-progress>

      <ol class="flex flex-col gap-3">
        @for (step of renderedSteps(); track step.id) {
          <li class="flex items-center gap-3">
            @switch (step.state) {
              @case ('done') {
                <ng-icon
                  class="text-success"
                  name="lucideCircleCheck"
                />
              }
              @case ('active') {
                <ng-icon
                  class="text-primary animate-spin"
                  name="lucideLoaderCircle"
                />
              }
              @case ('error') {
                <ng-icon
                  class="text-destructive"
                  name="lucideCircleX"
                />
              }
              @case ('future-capability') {
                <ng-icon
                  class="text-muted-foreground"
                  name="lucideCircleDashed"
                />
              }
              @default {
                <ng-icon
                  class="text-muted-foreground"
                  name="lucideCircle"
                />
              }
            }
            <span
              [class.text-muted-foreground]="
                step.state === 'pending' || step.state === 'future-capability'
              "
            >
              {{ step.label }}
            </span>
            @if (step.state === 'future-capability') {
              <span
                hlmBadge
                variant="outline"
              >
                {{ futureCapabilityLabel() }}
              </span>
            }
          </li>
        }
      </ol>

      @if (state().status === 'failed') {
        <div
          data-testid="pipeline-error"
          class="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-sm"
        >
          {{ state().error }}
        </div>
      }

      @if (state().status === 'done' && state().studyId; as studyId) {
        <div class="border-success/30 bg-success/10 text-success flex items-center justify-between rounded-md border px-3 py-2">
          <span class="text-sm font-medium">{{ completedLabel() }}</span>
          <a
            hlmBtn
            size="sm"
            [routerLink]="['/gap-finder/workbench/report', studyId]"
          >
            {{ viewReportLabel() }}
          </a>
        </div>
      }
    </div>
  `,
})
export class PipelineStepper {
  readonly state = input.required<StepperState>();

  readonly stepLabels = input<Record<StepId, string>>(DEFAULT_STEP_LABELS);
  readonly futureCapabilityLabel = input('Capacidad futura');
  readonly completedLabel = input('Estudio completado');
  readonly viewReportLabel = input('Ver informe');

  protected readonly renderedSteps = computed<RenderedStep[]>(() =>
    this.state().steps.map((step) => ({
      id: step.id,
      label: this.stepLabels()[step.id],
      state: step.state,
    })),
  );
}
