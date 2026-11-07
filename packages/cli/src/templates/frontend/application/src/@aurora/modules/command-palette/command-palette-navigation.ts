import type { Signal } from '@angular/core';

export interface CommandPaletteNavigationEntry {
  title: string;
  /** Titles of the groups above the entry, outermost first. */
  context: string[];
  url: string;
  icon?: string;
}

/**
 * Port: the screens the user can reach, already translated and filtered by permission.
 *
 * The navigation tree lives in the app layer, which `@aurora` cannot import (HR-PORTS-001), so the
 * scaffold binds an adapter in `aurora.provider.ts`. Every application built from the scaffold binds
 * it, and the palette injects it as required.
 */
export abstract class CommandPaletteNavigation {
  abstract readonly entries: Signal<CommandPaletteNavigationEntry[]>;
}
