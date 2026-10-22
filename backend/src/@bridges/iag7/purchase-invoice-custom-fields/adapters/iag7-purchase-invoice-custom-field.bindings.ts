import type { Provider } from '@nestjs/common';
import { Iag7PurchaseInvoiceCustomFieldSeeder } from './iag7-purchase-invoice-custom-field.seeder.js';

/**
 * The ready binding of the IAG7 purchase invoice custom fields: an installation spreads it in
 * `@config/business-partner-portal` to get the agency code (header) and the locator (line)
 * definitions seeded when the application boots.
 */
export const iag7PurchaseInvoiceCustomFieldBindings: Provider[] = [
  Iag7PurchaseInvoiceCustomFieldSeeder,
];
