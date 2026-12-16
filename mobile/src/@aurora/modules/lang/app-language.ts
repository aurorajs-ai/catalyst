import { inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { environment } from 'environments/environment';
import { lastValueFrom } from 'rxjs';

/**
 * Changes the language of the running application. The language of the device is the default
 * language of Transloco (see `provideLang`), so going back to it needs no state of its own.
 */
@Injectable({ providedIn: 'root' })
export class AppLanguage {
  private readonly transloco = inject(TranslocoService);

  /**
   * Makes `lang` the active language once its catalog is loaded. A language the installation does
   * not serve changes nothing. `isCurrent` is asked after the catalog loaded: an answer that no
   * longer applies must not switch the language.
   */
  async switchTo(lang: string, isCurrent: () => boolean = () => true): Promise<boolean> {
    if (!environment.lang.langs.includes(lang)) return false;
    await lastValueFrom(this.transloco.load(lang));
    if (!isCurrent()) return false;
    this.transloco.setActiveLang(lang);
    return true;
  }

  /** The device language was loaded at start, before the first navigation. */
  useDevice(): void {
    this.transloco.setActiveLang(this.transloco.getDefaultLang());
  }
}
