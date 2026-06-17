/**
 * lacrem-sync-once.ts
 * -------------------
 * Script de DEV (capa 2) — ejecuta UNA pasada de la sincronización de stock
 * de Lacrem SIN levantar servidor HTTP y SIN necesitar un scheduler activo.
 *
 * USO SEGURO:
 *   1. Deshabilita el cron para que no se dispare en paralelo:
 *        LACREM_SCHEDULER_ENABLED=false
 *
 *   2. Apunta la API de Lacrem a un mock local o a webhook.site para NO
 *      hacer POST al entorno de producción de Lacrem:
 *        LACREM_API_URL=http://localhost:4000/mock-lacrem
 *
 *   3. SAP Datasphere es solo lectura (GET), se puede apuntar al real o a un
 *      fixture local. Opciones:
 *        LACREM_SAP_API_BASE_URL=https://<tenant>.eu1.hcs.cloud.sap   (real, GET-only)
 *        LACREM_SAP_API_BASE_URL=http://localhost:4000/mock-sap        (fixture local)
 *
 *   4. Variables mínimas necesarias para que AppModule arranque (ajusta a tu
 *      entorno de dev local — NO uses valores de producción):
 *        LACREM_API_KEY=dev-dummy-key
 *        LACREM_SAP_CLIENT_ID=dev-client-id
 *        LACREM_SAP_CLIENT_SECRET=dev-secret
 *        LACREM_SAP_TOKEN_URL=http://localhost:4000/mock-sap/token
 *        LACREM_SAP_ENTITY=ZC_STOCK_VIEW
 *
 * EJECUCIÓN:
 *   LACREM_SCHEDULER_ENABLED=false \
 *   LACREM_API_URL=http://localhost:4000/mock-lacrem \
 *   [...resto de vars...] \
 *   pnpm --filter aurora-back lacrem:sync:once
 */

import { NestFactory } from '@nestjs/core';
import { LacremShipmentSyncService } from './src/@app/lacrem/shared';
import { AppModule } from './src/app.module';

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'warn', 'error'],
  });

  try {
    const syncService = app.get(LacremShipmentSyncService);
    await syncService.syncStock();
    console.log('[lacrem-sync-once] Sync completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('[lacrem-sync-once] Sync completed with error:', error);
    process.exit(1);
  } finally {
    await app.close();
  }
}

main();
