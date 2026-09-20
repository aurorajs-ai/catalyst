/**
 * Unit tests for LacremStockMapper.
 *
 * TDD — this spec was written BEFORE the implementation existed (red phase).
 * The test must FAIL when the mapper does not exist and PASS after it is created.
 *
 * Business rules verified:
 *   - Agrupa por clave `centro + '__' + material` y SUMA las 3 cantidades
 *     (libre_utilizacion, calidad, bloqueado) cuando hay duplicados.
 *   - Descarta registros cuyo campo WERKS está vacío ('') o ausente/null.
 *   - Mapea correctamente los ~11 campos SAP → Lacrem para registros únicos.
 */

import type { SapStockRecord } from './lacrem-stock.mapper.js';
import { LacremStockMapper } from './lacrem-stock.mapper.js';

const buildRecord = (overrides: Partial<SapStockRecord> = {}): SapStockRecord => ({
  WERKS: 'ES10',
  MATERIAL: 'MAT-001',
  MATERIAL_T: 'Mortero Lacrem 25kg',
  PRODUCTHIERARC1_Jerarqua_de_pr_T: 'Revestimientos',
  PRODUCTHIERARC2_Jerarqua_de_pr_T: 'Morteros',
  REGION_Direccin_T: 'Andalucía',
  REGION_Direccin: 'AND',
  POSTALCODE_Direccin: '41001',
  CANTIDAD_LIBRE_UTILIZACION: 100,
  CANTIDAD_CALIDAD: 10,
  CANTIDAD_BLOQUEADO: 5,
  ...overrides,
});

describe('LacremStockMapper', () => {
  describe('toLacremFormat', () => {
    it('returns an empty array when datasphereData is null', () => {
      const result = LacremStockMapper.toLacremFormat(null);
      expect(result).toEqual([]);
    });

    it('returns an empty array when datasphereData.value is missing', () => {
      const result = LacremStockMapper.toLacremFormat({ value: undefined });
      expect(result).toEqual([]);
    });

    it('returns an empty array when datasphereData.value is not an array', () => {
      const result = LacremStockMapper.toLacremFormat({ value: 'not-an-array' });
      expect(result).toEqual([]);
    });

    it('maps the ~11 fields from a single SAP record to the Lacrem format', () => {
      const input = {
        value: [buildRecord()],
      };

      const result = LacremStockMapper.toLacremFormat(input);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        centro: 'ES10',
        jerarquia_n2: 'Revestimientos',
        jerarquia_n3: 'Morteros',
        numero_material_codigo: 'MAT-001',
        numero_material_descripcion: 'Mortero Lacrem 25kg',
        region_descripcion: 'Andalucía',
        region_codigo: 'AND',
        codigo_postal: '41001',
        cantidad_libre_utilizacion: 100,
        cantidad_calidad: 10,
        cantidad_bloqueado: 5,
      });
    });

    it('groups by centro+material and SUMS the 3 quantities for duplicate keys', () => {
      const input = {
        value: [
          buildRecord({
            WERKS: 'ES10',
            MATERIAL: 'MAT-001',
            CANTIDAD_LIBRE_UTILIZACION: 100,
            CANTIDAD_CALIDAD: 10,
            CANTIDAD_BLOQUEADO: 5,
          }),
          buildRecord({
            WERKS: 'ES10',
            MATERIAL: 'MAT-001',
            CANTIDAD_LIBRE_UTILIZACION: 50,
            CANTIDAD_CALIDAD: 5,
            CANTIDAD_BLOQUEADO: 3,
          }),
        ],
      };

      const result = LacremStockMapper.toLacremFormat(input);

      expect(result).toHaveLength(1);
      expect(result[0].centro).toBe('ES10');
      expect(result[0].numero_material_codigo).toBe('MAT-001');
      expect(result[0].cantidad_libre_utilizacion).toBe(150);
      expect(result[0].cantidad_calidad).toBe(15);
      expect(result[0].cantidad_bloqueado).toBe(8);
    });

    it('keeps separate entries for different centro+material combinations', () => {
      const input = {
        value: [
          buildRecord({ WERKS: 'ES10', MATERIAL: 'MAT-001' }),
          buildRecord({ WERKS: 'ES10', MATERIAL: 'MAT-002' }),
          buildRecord({ WERKS: 'ES20', MATERIAL: 'MAT-001' }),
        ],
      };

      const result = LacremStockMapper.toLacremFormat(input);

      expect(result).toHaveLength(3);
    });

    it('discards records with empty WERKS', () => {
      const input = {
        value: [buildRecord({ WERKS: '' }), buildRecord({ WERKS: 'ES10' })],
      };

      const result = LacremStockMapper.toLacremFormat(input);

      expect(result).toHaveLength(1);
      expect(result[0].centro).toBe('ES10');
    });

    it('discards records with null or undefined WERKS (raw API boundary)', () => {
      // The SAP API may return null/undefined for WERKS at runtime even though the
      // TypeScript type says string. The mapper must guard against it.
      const rawPayload = {
        value: [
          { ...buildRecord(), WERKS: null },
          { ...buildRecord(), WERKS: undefined },
          buildRecord({ WERKS: 'ES10' }),
        ],
      };

      const result = LacremStockMapper.toLacremFormat(rawPayload);

      expect(result).toHaveLength(1);
      expect(result[0].centro).toBe('ES10');
    });

    it('treats missing numeric quantity fields as 0', () => {
      // Simulate a raw API payload where numeric fields may be absent.
      const rawPayload = {
        value: [
          {
            WERKS: 'ES10',
            MATERIAL: 'MAT-001',
            MATERIAL_T: 'Desc',
            PRODUCTHIERARC1_Jerarqua_de_pr_T: '',
            PRODUCTHIERARC2_Jerarqua_de_pr_T: '',
            REGION_Direccin_T: '',
            REGION_Direccin: '',
            POSTALCODE_Direccin: '',
            CANTIDAD_LIBRE_UTILIZACION: null,
            CANTIDAD_CALIDAD: null,
            CANTIDAD_BLOQUEADO: null,
          },
        ],
      };

      const result = LacremStockMapper.toLacremFormat(rawPayload);

      expect(result[0].cantidad_libre_utilizacion).toBe(0);
      expect(result[0].cantidad_calidad).toBe(0);
      expect(result[0].cantidad_bloqueado).toBe(0);
    });

    it('returns an empty array when all records have empty WERKS', () => {
      const input = {
        value: [buildRecord({ WERKS: '' }), buildRecord({ WERKS: '' })],
      };

      const result = LacremStockMapper.toLacremFormat(input);

      expect(result).toEqual([]);
    });
  });
});
