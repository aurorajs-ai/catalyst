/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem
 */
import { defineRelations } from 'drizzle-orm';

import { lacremShipmentTable } from '@app/lacrem/shipment';

export const lacremSchema = {
  lacremShipment: lacremShipmentTable,
};

export const lacremRelations = defineRelations(lacremSchema, (r) => ({
  lacremShipment: {},
}));
