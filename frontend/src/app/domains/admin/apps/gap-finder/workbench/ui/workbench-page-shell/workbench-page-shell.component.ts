/**
 * Reusable 5-state scaffold every analyst workbench view composes (design.md Decision 3, spec
 * `analyst-workbench-shell`). `normal` projects the real content via `<ng-content>`; the other
 * four states render chrome INSTEAD of (loading/error/empty) or ON TOP OF (degraded) it.
 *
 * Deliberately dumb: no `TranslocoService`, no data-access. All copy is `input()` with Spanish
 * defaults so the page — which already wraps everything in its own `*transloco` — can override
 * with translated strings. This sidesteps transloco-i18n RULE 1 ("never `*transloco` on an element
 * wrapping `<ng-content>`") by construction instead of working around it with `selectTranslation`.
 */
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRotateCw, lucideTriangleAlert } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';

export const WORKBENCH_STATE = {
  NORMAL: 'normal',
  LOADING: 'loading',
  EMPTY: 'empty',
  ERROR: 'error',
  DEGRADED: 'degraded',
} as const;

export type WorkbenchState = (typeof WORKBENCH_STATE)[keyof typeof WORKBENCH_STATE];

@Component({
  selector: 'au-workbench-page-shell',
  imports: [HlmSkeletonImports, HlmAlertImports, HlmButtonImports, NgIcon, RouterLink],
  providers: [provideIcons({ lucideTriangleAlert, lucideRotateCw })],
  // `block space-y-3`: the host must carry the page's vertical rhythm itself — projected
  // children (toolbar/table/pagination) are NOT direct children of the page container, so its
  // `space-y-3` (listContainerClass) cannot reach them. Without this, list-style pages render
  // their blocks glued together, drifting from the iam/tag reference layout.
  host: { class: 'block space-y-3' },
  template: `
    @switch (state()) {
      @case ('loading') {
        <div
          data-testid="shell-loading"
          class="space-y-3"
        >
          <hlm-skeleton class="h-8 w-1/3" />
          <hlm-skeleton class="h-40 w-full" />
          <hlm-skeleton class="h-24 w-full" />
        </div>
      }
      @case ('error') {
        <div
          data-testid="shell-error"
          hlmAlert
          variant="destructive"
        >
          <ng-icon name="lucideTriangleAlert" />
          <h3 hlmAlertTitle>{{ errorTitle() }}</h3>
          <p hlmAlertDescription>{{ errorMessage() }}</p>
          <div class="mt-3 flex items-center gap-2">
            <button
              data-testid="shell-retry-button"
              hlmBtn
              variant="outline"
              size="sm"
              (click)="retry.emit()"
            >
              <ng-icon
                name="lucideRotateCw"
                class="mr-1"
              />
              {{ retryLabel() }}
            </button>
            @if (healthUrl(); as url) {
              <a
                [routerLink]="url"
                hlmBtn
                variant="ghost"
                size="sm"
              >
                {{ healthLinkLabel() }}
              </a>
            }
          </div>
        </div>
      }
      @case ('empty') {
        <div
          data-testid="shell-empty"
          class="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-10 text-center"
        >
          <h3 class="text-sm font-medium">{{ emptyTitle() }}</h3>
          <p class="text-muted-foreground text-sm">{{ emptyDescription() }}</p>
          <button
            data-testid="shell-empty-action"
            hlmBtn
            variant="outline"
            size="sm"
            (click)="emptyAction.emit()"
          >
            {{ emptyActionLabel() }}
          </button>
        </div>
      }
      @default {
        @if (state() === 'degraded') {
          <div
            data-testid="shell-degraded-banner"
            class="border-warning/30 bg-warning/10 text-warning flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
          >
            <ng-icon name="lucideTriangleAlert" />
            <span>{{ degradedMessage() }}</span>
          </div>
        }
        <ng-content />
      }
    }
  `,
})
export class WorkbenchPageShell {
  readonly state = input.required<WorkbenchState>();

  readonly errorTitle = input('No se pudo cargar la información');
  readonly errorMessage = input('Ha ocurrido un error al consultar los datos.');
  readonly retryLabel = input('Reintentar');
  readonly healthLinkLabel = input('Ver salud del sistema');
  /** Optional route to a system-health view. `null` (default) hides the link — V8 does not exist yet. */
  readonly healthUrl = input<string | null>(null);

  readonly emptyTitle = input('Sin datos todavía');
  readonly emptyDescription = input('No hay información disponible para mostrar.');
  readonly emptyActionLabel = input('Actualizar');

  readonly degradedMessage = input('Algunos datos no están disponibles temporalmente.');

  readonly retry = output<void>();
  readonly emptyAction = output<void>();
}
