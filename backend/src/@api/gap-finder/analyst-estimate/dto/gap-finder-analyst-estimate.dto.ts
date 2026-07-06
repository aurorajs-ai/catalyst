/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderAnalystEstimateDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del vintage de estimación. UUID v4 generado automáticamente.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'FK a la empresa sobre la que se hizo la estimación. Indexado: es el filtro habitual para reconstruir la serie histórica de vintages de una empresa.',
    example: '34bb5859-977a-571c-a589-77e1bbfe8d7b',
  })
  companyId: string;

  @ApiProperty({
    type: () => GapFinderCompanyDto,
    description: 'GapFinderCompany [input here api field description]',
  })
  company?: GapFinderCompanyDto;

  @ApiProperty({
    type: Number,
    description:
      'Año fiscal que la estimación proyecta (p.ej. una estimación hecha en 2024 puede proyectar el fiscalYear 2025). No confundir con estimateDate: este campo es el año objeto de la predicción, no cuándo se hizo.',
  })
  targetFiscalYear: number;

  @ApiProperty({
    type: String,
    description:
      'Fecha en que se capturó esta estimación concreta — el "vintage". Es la clave temporal de la serie append-only: dos filas con el mismo companyId y targetFiscalYear pero distinto estimateDate son dos vintages distintos, ambos válidos y conservados (ADR-004).',
  })
  estimateDate: string;

  @ApiProperty({
    type: Number,
    description:
      'Ingresos estimados para targetFiscalYear en la divisa de reporte de la empresa. Magnitud financiera absoluta (D4): decimal[18,2]. NULL si el proveedor no publicó estimación de ingresos en este vintage.',
  })
  revenueEstimate?: number;

  @ApiProperty({
    type: Number,
    description:
      'Beneficio por acción (earnings per share) estimado para targetFiscalYear. A diferencia de revenueEstimate (magnitud absoluta de empresa), eps es un valor por acción del orden de unidades o decenas; se trata como la familia "precios" de D4 (decimal[12,4]) por ser un importe monetario pequeño con precisión de céntimos de céntimo, igual que fairValue o price en study. NULL si el proveedor no publicó estimación de EPS en este vintage.',
  })
  epsEstimate?: number;

  @ApiProperty({
    type: Number,
    description:
      'Extremo alto del rango de estimaciones de ingresos entre los analistas cubiertos en este vintage. Junto con revenueEstimateLow, permite medir la dispersión (consenso vs. desacuerdo) del panel de analistas. NULL si el proveedor no reporta rango.',
  })
  revenueEstimateHigh?: number;

  @ApiProperty({
    type: Number,
    description:
      'Extremo bajo del rango de estimaciones de ingresos entre los analistas cubiertos en este vintage. NULL si el proveedor no reporta rango.',
  })
  revenueEstimateLow?: number;

  @ApiProperty({
    type: Number,
    description:
      'Número de analistas cuyas estimaciones componen este vintage (renombrado de n_analysts del PRD por D7: se prefiere el nombre semántico al literal de la columna SQL). Usado para ponderar la fiabilidad del consenso: una estimación de 20 analistas pesa distinto que una de 2. NULL si el proveedor no reporta el tamaño del panel.',
  })
  analystCount?: number;

  @ApiProperty({
    type: String,
    description:
      'Identificador del adaptador o proveedor de datos que capturó este vintage (p.ej. "fmp"). Referencia informativa a gap-finder/source-registry.code; deliberadamente NO es FK: el vintage debe sobrevivir aunque la fuente se dé de baja del registro.',
  })
  source?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo; en una serie append-only equivale de facto al momento de captura del vintage.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación del registro. En la práctica no debería cambiar tras la creación (append-only), pero se mantiene por consistencia con la arquitectura Aurora.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica vintage activo. El borrado (delete/deleteById) se mantiene disponible como corrección administrativa ante una captura errónea (D6); no forma parte del flujo normal de la serie.',
  })
  deletedAt?: string;
}
