import { Component, inject } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmKbdImports } from '@spartan-ng/helm/kbd';
import { isMacPlatform } from './command-palette-platform';
import { CommandPaletteService } from './command-palette.service';

/** Header button that opens the palette and shows the shortcut of the user's system. */
@Component({
  selector: 'au-command-palette-trigger',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmKbdImports],
  providers: [provideTranslocoScope('command-palette'), provideIcons({ lucideSearch })],
  template: `
    <ng-container *transloco="let t; scope: 'command-palette'">
      <button
        data-testid="command-palette-trigger"
        type="button"
        class="max-sm:border-transparent! max-sm:bg-transparent! max-sm:shadow-none!"
        hlmBtn
        variant="outline"
        size="sm"
        (click)="palette.open()"
      >
        <ng-icon name="lucideSearch" />
        <span class="max-sm:sr-only">{{ t('command-palette.Trigger') }}</span>
        <kbd
          class="max-sm:hidden"
          hlmKbd
        >
          {{ shortcut }}
        </kbd>
      </button>
    </ng-container>
  `,
})
export class CommandPaletteTrigger {
  protected readonly palette = inject(CommandPaletteService);
  protected readonly shortcut = isMacPlatform() ? '⌘ K' : 'Ctrl K';
}
