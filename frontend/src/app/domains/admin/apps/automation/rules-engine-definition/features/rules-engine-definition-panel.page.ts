import { Component } from '@angular/core';
import { listContainerClass } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTableProperties } from '@ng-icons/lucide';

@Component({
  selector: 'automation-rules-engine-definition-panel',
  providers: [provideTranslocoScope('automation'), provideIcons({ lucideTableProperties })],
  imports: [TranslocoDirective, NgIcon],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideTableProperties"
              class="text-[1em]"
            />
            {{ t('automation.rules-engine-definition.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ t('automation.rules-engine-definition.Subtitle') }}
          </p>
        </div>
      </div>
    </div>
  `,
})
export default class RulesEngineDefinitionPanelPage {
  protected readonly containerClass = listContainerClass('standalone');
}
