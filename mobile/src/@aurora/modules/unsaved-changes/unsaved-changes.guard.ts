import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { TranslocoService } from '@jsverse/transloco';

/** Implemented by the page that owns the form. Reset it after saving, before navigating away. */
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/**
 * Route guard shared by every form page. Links, the browser back and the hardware back all reach
 * it, because each one is a router navigation. Any answer other than an explicit confirmation
 * (cancel, backdrop, hardware back closing the alert) keeps the user on the form.
 */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = async (page) => {
  if (!page.hasUnsavedChanges()) return true;

  const alerts = inject(AlertController);
  const transloco = inject(TranslocoService);

  const alert = await alerts.create({
    header: transloco.translate('UnsavedChangesTitle'),
    message: transloco.translate('UnsavedChangesMessage'),
    buttons: [
      { text: transloco.translate('Stay'), role: 'cancel' },
      { text: transloco.translate('Leave'), role: 'confirm' },
    ],
  });
  await alert.present();
  const { role } = await alert.onDidDismiss();
  return role === 'confirm';
};
