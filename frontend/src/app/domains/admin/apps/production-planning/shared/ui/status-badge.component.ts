import { Component, computed, input } from '@angular/core';

/**
 * Maps a color token (from `getStatusColor`/`getTypeStopColor`) to a STATIC
 * Tailwind class string. Must stay a literal switch (not template-literal
 * interpolation like `bg-${color}-100`) so Tailwind's JIT scanner can see
 * the class names at build time — a dynamically-built class name is
 * invisible to the scanner and silently renders unstyled.
 */
function colorToClasses(color: string): string {
  switch (color) {
    case 'gray':
      return 'bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-300';
    case 'orange':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300';
    case 'red':
      return 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300';
    case 'purple':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300';
    case 'brown':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300';
    case 'blue':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300';
    case 'green':
      return 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-300';
  }
}

/** Small colored pill for status/typeStop enums — the Spartan-friendly replacement for the legacy `<au-chip>`. */
@Component({
  selector: 'production-planning-status-badge',
  host: { class: 'inline-flex' },
  template: `
    <span
      class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold tracking-wide uppercase"
      [class]="classes()"
    >
      <ng-content />
    </span>
  `,
})
export class StatusBadge {
  readonly color = input.required<string>();
  protected readonly classes = computed(() => colorToClasses(this.color()));
}
