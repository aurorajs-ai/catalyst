/**
 * LacremStockMapper
 *
 * Pure transformation function: receives an OData response from SAP Datasphere
 * and returns the stock records in Lacrem format.
 *
 * Business rules applied:
 *   @rule BR-LACREM-SHIPMENT-001 — Agrupa por clave (WERKS + MATERIAL) y suma
 *     las cantidades libre_utilizacion, calidad y bloqueado para cada grupo.
 *   @rule BR-LACREM-SHIPMENT-002 — Descarta registros con WERKS vacío o ausente.
 *
 * This is a stateless class with a single static method — no NestJS DI, no side
 * effects. Tests verify all business rules directly.
 */

/**
 * Represents a single record as returned by the SAP Datasphere OData endpoint.
 * Field names match the SAP column identifiers exactly (no renaming at this layer).
 */
export interface SapStockRecord {
  WERKS: string;
  MATERIAL: string;
  MATERIAL_T: string;
  PRODUCTHIERARC1_Jerarqua_de_pr_T: string;
  PRODUCTHIERARC2_Jerarqua_de_pr_T: string;
  REGION_Direccin_T: string;
  REGION_Direccin: string;
  POSTALCODE_Direccin: string;
  CANTIDAD_LIBRE_UTILIZACION: number;
  CANTIDAD_CALIDAD: number;
  CANTIDAD_BLOQUEADO: number;
}

/**
 * Represents a stock record in the format expected by the Lacrem API.
 */
export interface LacremStockRecord {
  centro: string;
  jerarquia_n2: string;
  jerarquia_n3: string;
  numero_material_codigo: string;
  numero_material_descripcion: string;
  region_descripcion: string;
  region_codigo: string;
  codigo_postal: string;
  cantidad_libre_utilizacion: number;
  cantidad_calidad: number;
  cantidad_bloqueado: number;
}

/**
 * Shape of the raw OData response from SAP Datasphere.
 * The `value` array contains one record per WERKS+MATERIAL+storage-location row;
 * the mapper aggregates them into one record per WERKS+MATERIAL pair.
 */
export interface SapDatasphereStockResponse {
  value: SapStockRecord[];
}

export class LacremStockMapper {
  /**
   * Transforms a raw SAP Datasphere OData response into the Lacrem stock format.
   *
   * Steps:
   *  1. Guard — returns [] when the response is null/undefined or value is not an array.
   *  2. Discard — skips records where WERKS is falsy (empty string, null, undefined).
   *  3. Group & sum — accumulates the 3 quantity fields per WERKS+MATERIAL key.
   *
   * @param datasphereData — raw response from the Datasphere endpoint (typed as unknown
   *   at the boundary; the guard ensures we only access `.value` after the Array check).
   */
  static toLacremFormat(datasphereData: unknown): LacremStockRecord[] {
    if (!datasphereData || typeof datasphereData !== 'object') {
      return [];
    }

    // Narrow: confirm .value is an array before iterating.
    const response = datasphereData as { value?: unknown };
    if (!Array.isArray(response.value)) {
      return [];
    }

    const grouped = new Map<string, LacremStockRecord>();

    for (const rawItem of response.value) {
      // Each element comes from an external API — treat as unknown and narrow.
      const item = rawItem as Partial<SapStockRecord>;

      // @rule BR-LACREM-SHIPMENT-002 — discard records with missing or empty WERKS.
      if (!item.WERKS) {
        continue;
      }

      const key = `${item.WERKS}__${item.MATERIAL ?? ''}`;

      const libre = item.CANTIDAD_LIBRE_UTILIZACION ?? 0;
      const calidad = item.CANTIDAD_CALIDAD ?? 0;
      const bloqueado = item.CANTIDAD_BLOQUEADO ?? 0;

      if (grouped.has(key)) {
        // @rule BR-LACREM-SHIPMENT-001 — accumulate quantities for duplicate keys.
        const existing = grouped.get(key)!;
        existing.cantidad_libre_utilizacion += libre;
        existing.cantidad_calidad += calidad;
        existing.cantidad_bloqueado += bloqueado;
      } else {
        grouped.set(key, {
          centro: item.WERKS,
          jerarquia_n2: item.PRODUCTHIERARC1_Jerarqua_de_pr_T ?? '',
          jerarquia_n3: item.PRODUCTHIERARC2_Jerarqua_de_pr_T ?? '',
          numero_material_codigo: item.MATERIAL ?? '',
          numero_material_descripcion: item.MATERIAL_T ?? '',
          region_descripcion: item.REGION_Direccin_T ?? '',
          region_codigo: item.REGION_Direccin ?? '',
          codigo_postal: item.POSTALCODE_Direccin ?? '',
          cantidad_libre_utilizacion: libre,
          cantidad_calidad: calidad,
          cantidad_bloqueado: bloqueado,
        });
      }
    }

    return Array.from(grouped.values());
  }
}
