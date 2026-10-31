import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: 'ul[hlmSidebarMenuSub]',
  exportAs: 'hlmSidebarMenuSub',
  host: {
    'data-slot': 'sidebar-menu-sub',
    'data-sidebar': 'menu-sub',
  },
})
export class HlmSidebarMenuSub {
  constructor() {
    /* #region customizations */
    // Customization over mx-3.5 to ml-3.5, to provide more space for the text in the submenus.
    // Customization over px-2.5 to pl-2.5, to provide more space for the text in the submenus.
    classes(
      () =>
        'border-sidebar-border ml-3.5 translate-x-px gap-1 border-s pl-2.5 py-0.5 group-data-[collapsible=icon]:hidden rtl:-translate-x-px flex min-w-0 flex-col',
    );
    /* #endregion customizations */
  }
}
