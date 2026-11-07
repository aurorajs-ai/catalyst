import { computed, inject, Injectable, Injector, signal } from '@angular/core';
import {
  CommandPaletteNavigation,
  type CommandPaletteNavigationEntry,
} from '@aurora/modules/command-palette/command-palette-navigation';
import type { NavigationTreeService } from './navigation-tree.service';
import type { NavItem, NavSubItem } from './types';

/**
 * Adapter of the `CommandPaletteNavigation` port: the leaves of the sidebar tree. `navSecondary`
 * is left out because it holds no screens of the application.
 *
 * `aurora.provider.ts` imports this file from the root providers, so it must not import the tree
 * statically: the tree reaches `navigation-data.ts`, every bounded context's navigation and icons,
 * which would become eager. The tree loads behind a dynamic import, like the assistant in
 * `ToolsCommandPaletteAssistant`; until it loads the list is empty.
 */
@Injectable()
export class SidebarCommandPaletteNavigation extends CommandPaletteNavigation {
  private readonly tree = signal<NavigationTreeService | null>(null);

  readonly entries = computed(() => {
    const tree = this.tree();
    return tree ? [...this.leaves(tree.projects(), []), ...this.leaves(tree.navMain(), [])] : [];
  });

  constructor() {
    super();
    const injector = inject(Injector);
    void import('./navigation-tree.service').then((module) =>
      this.tree.set(injector.get(module.NavigationTreeService)),
    );
  }

  private leaves(
    items: (NavItem | NavSubItem)[],
    context: string[],
  ): CommandPaletteNavigationEntry[] {
    return items.flatMap((item) =>
      item.items?.length
        ? this.leaves(item.items, [...context, item.title])
        : [{ title: item.title, context, url: item.url, icon: item.icon }],
    );
  }
}
