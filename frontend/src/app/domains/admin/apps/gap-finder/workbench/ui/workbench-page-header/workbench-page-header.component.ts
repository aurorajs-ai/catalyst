/**
 * Reusable page-level header for every analyst workbench view — icon + title + subtitle on the
 * left, an optional actions slot on the right. Renders EXACTLY the admin dashboard's header markup
 * (`dashboard.component.ts`: `flex items-center justify-between gap-4` row, `<h1 class="flex
 * items-center gap-2 text-2xl font-bold tracking-tight">` with a `text-[1em]` `<ng-icon>`, and a
 * muted `<p class="mt-1 text-sm">` subtitle) so the 9 workbench views share the SAME header code as
 * the rest of the admin screens, not just a lookalike (hard user requirement).
 *
 * Always rendered ABOVE the 5-state `WorkbenchPageShell`, so the header shows in every state
 * (loading/empty/error/degraded/normal) — same as the dashboard.
 *
 * Dumb by design: no `TranslocoService`, no data-access — the consuming page resolves the
 * translated title/subtitle and passes them in, mirroring `WorkbenchPageShell` /`WorkbenchCard`.
 * The lucide icon must be registered by the CONSUMING page's `provideIcons` (ng-icon resolves the
 * name against the ambient icon registry); this component only renders `<ng-icon [name]>`.
 */
import { Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'au-workbench-page-header',
  imports: [NgIcon],
  host: { class: 'block' },
  template: `
    <div class="mb-2 flex items-center justify-between gap-4">
      <div>
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            class="text-[1em]"
            [name]="icon()"
          />
          {{ title() }}
        </h1>
        <p class="text-muted-foreground mt-1 text-sm">{{ subtitle() }}</p>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <ng-content select="[actions]" />
      </div>
    </div>
  `,
})
export class WorkbenchPageHeader {
  /** Lucide icon name (e.g. `lucideFlaskConical`); must be registered in the consuming page. */
  readonly icon = input.required<string>();
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
}
