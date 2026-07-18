/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { langFlagIconName, langFlagIcons, LangService } from '@aurora';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLanguages } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type CommonCountry, type CoreLang } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-country-list-translations-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideLanguages, ...langFlagIcons })],
  template: `
    <ng-container *transloco="let t">
      <div class="flex">
        <button
          class="h-6 w-6 p-0.5"
          [class.text-destructive]="hasMissingTranslation()"
          [hlmDropdownMenuTrigger]="menu"
          align="start"
          hlmBtn
          variant="ghost"
        >
          <ng-icon name="lucideLanguages" />
          <span class="sr-only">{{ t('OpenMenu') }}</span>
        </button>
        <ng-template #menu>
          <hlm-dropdown-menu class="w-48">
            @for (lang of langService.panel(); track lang.id) {
              <button
                [class.text-destructive]="!isTranslated(lang.iso6392)"
                hlmDropdownMenuItem
                (click)="onLang(lang)"
              >
                <!-- #region AI customizations — flag icon resolved from the catalog flag code -->
                @if (flagIcon(lang); as icon) {
                  <ng-icon
                    class="mr-2"
                    [name]="icon"
                  />
                } @else {
                  <span class="mr-2">{{ lang.name }}</span>
                }
                <!-- #endregion AI customizations -->
                {{ isTranslated(lang.iso6392) ? t('Edit') : t('New.M') }}
              </button>
            }
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class CountryListTranslationsCell {
  // injections
  private readonly router = inject(Router);
  readonly langService = inject(LangService);
  private readonly context = injectFlexRenderContext<CellContext<CommonCountry, unknown>>();

  // #region AI customizations — flag icon resolved from the catalog flag code
  flagIcon(lang: CoreLang): string | undefined {
    return langFlagIconName(lang.image);
  }
  // #endregion AI customizations

  isTranslated(iso6392: string): boolean {
    return this.context.row.original.translatedLocales?.includes(iso6392) ?? false;
  }

  hasMissingTranslation(): boolean {
    return this.langService
      .panel()
      .some((lang) => lang.isActive && !this.isTranslated(lang.iso6392));
  }

  onLang(lang: CoreLang) {
    const mode = this.isTranslated(lang.iso6392) ? 'edit' : 'new';
    this.router.navigate(['/common/country', mode, this.context.row.original.id, lang.iso6392]);
  }
}
