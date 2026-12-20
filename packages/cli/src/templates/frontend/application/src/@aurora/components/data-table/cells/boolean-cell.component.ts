import { Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideMinus } from '@ng-icons/lucide';
import type { RowData } from '@tanstack/angular-table';
import { injectAuroraRenderContext, type AuroraCellContext } from '../lib/table-engine';

@Component({
  selector: 'au-boolean-cell',
  imports: [NgIcon],
  providers: [provideIcons({ lucideCheck, lucideMinus })],
  template: `
    <ng-icon
      class="text-[length:--spacing(4)]"
      [attr.aria-label]="value ? 'true' : 'false'"
      [name]="value ? trueIcon() : falseIcon()"
      [class]="value ? trueClass() : falseClass()"
    />
  `,
})
export class BooleanCell<T extends RowData = RowData> {
  readonly trueIcon = input<string>('lucideCheck');
  readonly falseIcon = input<string>('lucideMinus');
  readonly trueClass = input<string>('text-emerald-600');
  readonly falseClass = input<string>('text-muted-foreground/60');

  private readonly context = injectAuroraRenderContext<AuroraCellContext<T, boolean>>();

  protected get value(): boolean {
    return this.context.getValue();
  }
}
