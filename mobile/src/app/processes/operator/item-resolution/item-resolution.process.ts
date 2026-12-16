import { ProcessDescriptor } from '@aurora/modules/processes';
import { constructOutline } from 'ionicons/icons';

export const ITEM_RESOLUTION_PATH = 'operator/item-resolution';
export const ITEM_RESOLUTION_ROUTE = `/${ITEM_RESOLUTION_PATH}`;

/**
 * Permissions of the operation, as the server checks them: the list and the record
 * (`fixture.statefulItem.get`), the resolution (`.update`), and the `ERROR` state looked up by its
 * code (`automation.stateMachineState.get`). The manual transition also needs a role assigned to it
 * on the server; that is configuration there, not a permission here.
 */
export const itemResolutionProcess: ProcessDescriptor = {
  id: 'operator/item-resolution',
  route: ITEM_RESOLUTION_ROUTE,
  titleKey: 'fixture.itemResolution.Title',
  icon: constructOutline,
  permissions: [
    'fixture.statefulItem.get',
    'fixture.statefulItem.update',
    'automation.stateMachineState.get',
  ],
};
