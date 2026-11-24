/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem
 */
import { defineRelations } from 'drizzle-orm';

import { lacremShipmentTable } from '@app/lacrem/shipment/index.js';

export const lacremSchema = {
  lacremShipment: lacremShipmentTable,
};

export const lacremRelations = defineRelations(lacremSchema, () => ({
  lacremShipment: {},
}));
