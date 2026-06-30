/**
 * Phase 2 mock data — replaced by GraphQL catalog query in Phase 3.
 * 12 reports across 5 categories, deterministic.
 */
import type { ReportDefinition } from '../../../../../../@aurora/report-viewer/report-viewer.types';

const now = new Date();
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();

export const MOCK_REPORTS: ReportDefinition[] = [
  // ── Ventas ──────────────────────────────────────────────────────────────
  {
    id: 'ventas-region',
    definitionKey: 'reporting.ventas.region',
    name: 'Ventas por región',
    description:
      'Muestra el total de ventas agrupado por región geográfica para el período seleccionado.',
    category: 'Ventas',
    owner: 'Equipo Comercial',
    updateFrequency: 'Diario',
    lastRunAt: hoursAgo(2),
    lastRowCount: 56,
    resultMode: 'client',
    columns: [
      { key: 'region', role: 'dimension', label: 'Región' },
      { key: 'total', role: 'measure', label: 'Total', unit: '€' },
      { key: 'pedidos', role: 'measure', label: 'Pedidos' },
    ],
    filterDescriptors: [
      { field: 'fecha', label: 'Período', widget: 'date-range' },
      {
        field: 'region',
        label: 'Región',
        widget: 'select',
        options: [
          { value: 'Norte', label: 'Norte' },
          { value: 'Sur', label: 'Sur' },
          { value: 'Centro', label: 'Centro' },
        ],
      },
    ],
  },
  {
    id: 'ventas-producto',
    definitionKey: 'reporting.ventas.producto',
    name: 'Ventas por producto',
    description: 'Desglose de ventas por producto y categoría de producto.',
    category: 'Ventas',
    owner: 'Equipo Comercial',
    updateFrequency: 'Semanal',
    lastRunAt: hoursAgo(24),
    lastRowCount: 320,
    resultMode: 'server',
    columns: [
      { key: 'producto', role: 'dimension', label: 'Producto' },
      { key: 'categoria', role: 'dimension', label: 'Categoría' },
      { key: 'unidades', role: 'measure', label: 'Unidades' },
      { key: 'ingresos', role: 'measure', label: 'Ingresos', unit: '€' },
    ],
  },
  {
    id: 'ventas-cliente',
    definitionKey: 'reporting.ventas.cliente',
    name: 'Top clientes por facturación',
    description: 'Ranking de clientes ordenados por volumen de facturación.',
    category: 'Ventas',
    owner: 'Dirección Comercial',
    updateFrequency: 'Mensual',
    lastRunAt: hoursAgo(48),
    lastRowCount: 142,
    resultMode: 'client',
    columns: [
      { key: 'cliente', role: 'dimension', label: 'Cliente' },
      { key: 'facturacion', role: 'measure', label: 'Facturación', unit: '€' },
    ],
  },

  // ── Finanzas ─────────────────────────────────────────────────────────────
  {
    id: 'finanzas-balance',
    definitionKey: 'reporting.finanzas.balance',
    name: 'Balance mensual',
    description: 'Resumen de ingresos y gastos agrupados por mes.',
    category: 'Finanzas',
    owner: 'Dpto. Financiero',
    updateFrequency: 'Mensual',
    lastRunAt: hoursAgo(6),
    lastRowCount: 24,
    resultMode: 'client',
    columns: [
      { key: 'mes', role: 'dimension', label: 'Mes' },
      { key: 'ingresos', role: 'measure', label: 'Ingresos', unit: '€' },
      { key: 'gastos', role: 'measure', label: 'Gastos', unit: '€' },
      { key: 'margen', role: 'measure', label: 'Margen', unit: '%' },
    ],
  },
  {
    id: 'finanzas-cuentas',
    definitionKey: 'reporting.finanzas.cuentas',
    name: 'Cuentas por cobrar',
    description: 'Facturas pendientes de cobro agrupadas por antigüedad.',
    category: 'Finanzas',
    owner: 'Dpto. Financiero',
    updateFrequency: 'Diario',
    lastRunAt: hoursAgo(1),
    lastRowCount: 87,
    resultMode: 'server',
    columns: [
      { key: 'cliente', role: 'dimension', label: 'Cliente' },
      { key: 'antiguedad', role: 'dimension', label: 'Antigüedad' },
      { key: 'importe', role: 'measure', label: 'Importe', unit: '€' },
    ],
  },

  // ── RRHH ──────────────────────────────────────────────────────────────────
  {
    id: 'rrhh-plantilla',
    definitionKey: 'reporting.rrhh.plantilla',
    name: 'Plantilla por departamento',
    description: 'Distribución de empleados activos por departamento y tipo de contrato.',
    category: 'RRHH',
    owner: 'Recursos Humanos',
    updateFrequency: 'Semanal',
    lastRunAt: hoursAgo(72),
    lastRowCount: 18,
    resultMode: 'client',
    columns: [
      { key: 'departamento', role: 'dimension', label: 'Departamento' },
      { key: 'contrato', role: 'dimension', label: 'Tipo contrato' },
      { key: 'empleados', role: 'measure', label: 'Empleados' },
    ],
  },
  {
    id: 'rrhh-absentismo',
    definitionKey: 'reporting.rrhh.absentismo',
    name: 'Absentismo laboral',
    description: 'Horas de ausencia por departamento y motivo.',
    category: 'RRHH',
    owner: 'Recursos Humanos',
    updateFrequency: 'Mensual',
    lastRunAt: hoursAgo(120),
    lastRowCount: 42,
    resultMode: 'client',
    columns: [
      { key: 'departamento', role: 'dimension', label: 'Departamento' },
      { key: 'motivo', role: 'dimension', label: 'Motivo' },
      { key: 'horas', role: 'measure', label: 'Horas' },
    ],
  },

  // ── Operaciones ───────────────────────────────────────────────────────────
  {
    id: 'ops-incidencias',
    definitionKey: 'reporting.ops.incidencias',
    name: 'Incidencias por tipo',
    description: 'Tickets de soporte agrupados por tipo y prioridad.',
    category: 'Operaciones',
    owner: 'IT Operaciones',
    updateFrequency: 'Diario',
    lastRunAt: hoursAgo(3),
    lastRowCount: 234,
    resultMode: 'server',
    columns: [
      { key: 'tipo', role: 'dimension', label: 'Tipo' },
      { key: 'prioridad', role: 'dimension', label: 'Prioridad' },
      { key: 'tickets', role: 'measure', label: 'Tickets' },
      { key: 'horas_resolucion', role: 'measure', label: 'Horas resol.' },
    ],
  },
  {
    id: 'ops-sla',
    definitionKey: 'reporting.ops.sla',
    name: 'Cumplimiento SLA',
    description: 'Porcentaje de cumplimiento de acuerdos de nivel de servicio por equipo.',
    category: 'Operaciones',
    owner: 'IT Operaciones',
    updateFrequency: 'Semanal',
    lastRunAt: hoursAgo(36),
    lastRowCount: 12,
    resultMode: 'client',
    columns: [
      { key: 'equipo', role: 'dimension', label: 'Equipo' },
      { key: 'sla_pct', role: 'measure', label: 'SLA', unit: '%' },
    ],
  },

  // ── Marketing ─────────────────────────────────────────────────────────────
  {
    id: 'mkt-campanas',
    definitionKey: 'reporting.mkt.campanas',
    name: 'Rendimiento de campañas',
    description: 'Métricas de conversión y ROI por campaña de marketing.',
    category: 'Marketing',
    owner: 'Equipo Marketing',
    updateFrequency: 'Semanal',
    lastRunAt: hoursAgo(12),
    lastRowCount: 48,
    resultMode: 'client',
    columns: [
      { key: 'campana', role: 'dimension', label: 'Campaña' },
      { key: 'canal', role: 'dimension', label: 'Canal' },
      { key: 'impresiones', role: 'measure', label: 'Impresiones' },
      { key: 'conversiones', role: 'measure', label: 'Conversiones' },
      { key: 'roi', role: 'measure', label: 'ROI', unit: '%' },
    ],
  },
  {
    id: 'mkt-leads',
    definitionKey: 'reporting.mkt.leads',
    name: 'Leads por canal',
    description: 'Volumen y calidad de leads generados por canal de adquisición.',
    category: 'Marketing',
    owner: 'Equipo Marketing',
    updateFrequency: 'Diario',
    lastRunAt: hoursAgo(5),
    lastRowCount: 1842,
    resultMode: 'server',
    columns: [
      { key: 'canal', role: 'dimension', label: 'Canal' },
      { key: 'leads', role: 'measure', label: 'Leads' },
      { key: 'calificados', role: 'measure', label: 'Calificados' },
    ],
  },
  {
    id: 'mkt-social',
    definitionKey: 'reporting.mkt.social',
    name: 'Engagement redes sociales',
    description: 'Métricas de engagement en redes sociales por plataforma y período.',
    category: 'Marketing',
    owner: 'Equipo Marketing',
    updateFrequency: 'Diario',
    lastRunAt: hoursAgo(8),
    lastRowCount: 96,
    resultMode: 'client',
    columns: [
      { key: 'plataforma', role: 'dimension', label: 'Plataforma' },
      { key: 'seguidores', role: 'measure', label: 'Seguidores' },
      { key: 'engagement', role: 'measure', label: 'Engagement', unit: '%' },
    ],
  },
];
