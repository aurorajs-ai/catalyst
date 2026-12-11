import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { HlmInputGroupButton } from '@spartan-ng/helm/input-group';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import type { Option } from '../types';

/**
 * Plain single-select for many-to-one relationships with a small catalog (under ~20 options)
 * preloaded by the route resolver. Presentation only: no search, no fetching. For a searchable
 * list see `<au-search-select>`; for server-side search see `<au-async-search-select>`.
 *
 * `hlm-select-trigger` renders a `<button>`, so the optional clear button cannot live inside it:
 * it is overlaid on the chevron slot, outside the trigger, the same technique as
 * `<au-grid-select-element>`. The helm chevron is hidden from here (`data-clearable` on the host
 * plus a group variant on the trigger class) while the clear button shows.
 *
 * Signal Forms (native): bind the field with `[formField]` — `value` is a `model()`, so the
 * component satisfies `FormValueControl<string | null>`.
 *
 * @example
 * <au-select
 *   inputId="clientId"
 *   [formField]="form.clientId"
 *   [options]="clientOptions()"
 *   showClear
 * />
 */
@Component({
  selector: 'au-select',
  imports: [HlmSelectImports, NgIcon, HlmInputGroupButton, TranslocoPipe],
  providers: [provideIcons({ lucideX })],
  host: {
    class: 'group/au-select relative block',
    '[attr.data-clearable]': 'canClear()',
  },
  template: `
    <hlm-select
      [value]="value()"
      [disabled]="disabled()"
      [itemToString]="optionToString"
      (valueChange)="onValueChange($event)"
      (closed)="touch.emit()"
    >
      <!-- The clear button sits outside the trigger, so the trigger's own dark-mode hover
           (dark:hover:bg-input/50) would end under the pointer on it: the group hover keeps it
           over the whole box. In light mode the trigger has no hover background, so none is added. -->
      <hlm-select-trigger
        class="dark:group-data-[clearable=true]/au-select:group-hover/au-select:bg-input/50 w-full group-data-[clearable=true]/au-select:[&>ng-icon]:invisible"
        [buttonId]="triggerId()"
      >
        <hlm-select-value [placeholder]="placeholder()" />
      </hlm-select-trigger>
      <hlm-select-content *hlmSelectPortal>
        @for (opt of options(); track opt.value) {
          <hlm-select-item
            [value]="opt.value"
            [disabled]="opt.disabled ?? false"
          >
            {{ opt.label }}
          </hlm-select-item>
        }
      </hlm-select-content>
    </hlm-select>

    <!-- Same trailing slot as the chevron (a flex box centers the icon, never a translate). -->
    @if (canClear()) {
      <div
        class="text-muted-foreground pointer-events-none absolute inset-y-0 end-0 flex items-center pe-1"
      >
        <button
          type="button"
          class="pointer-events-auto"
          [attr.aria-label]="'Clear' | transloco"
          data-slot="select-clear"
          hlmInputGroupButton
          size="icon-xs"
          variant="ghost"
          (click)="clear()"
        >
          <ng-icon name="lucideX" />
        </button>
      </div>
    }
  `,
})
export class Select {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private static idSequence = 0;

  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string | null>` and binds via `[formField]` (Signal Forms).
  readonly value = model<string | null>(null);
  readonly options = input<Option[]>([]);
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('Select...');
  readonly disabled = input<boolean>(false);
  // Opt-in clear button, for nullable relations whose value the user must be able to unset.
  readonly showClear = input<boolean, unknown>(false, { transform: booleanAttribute });

  readonly touch = output<void>();

  // Fallback id for the trigger when `inputId` is not supplied, so it is never id-less.
  private readonly fallbackTriggerId = `aurora-select-trigger-${++Select.idSequence}`;

  protected readonly triggerId = computed<string>(() => this.inputId() || this.fallbackTriggerId);

  protected readonly canClear = computed<boolean>(
    () => this.showClear() && this.value() !== null && !this.disabled(),
  );

  protected readonly optionToString = (value: string | null): string =>
    this.options().find((o) => o.value === value)?.label ?? '';

  protected onValueChange(value: unknown): void {
    this.value.set((value as string | null | undefined) ?? null);
  }

  protected clear(): void {
    this.value.set(null);
    // The clear button is destroyed by this change, so its focus would fall to <body>.
    this.host.nativeElement.querySelector<HTMLElement>('[data-slot="select-trigger"]')?.focus();
  }
}
