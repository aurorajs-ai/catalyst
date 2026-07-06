/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyDto } from '@api/gap-finder/study';
import {
  GapFinderStudyRunCurrentStepEnum,
  GapFinderStudyRunOriginEnum,
  GapFinderStudyRunStatusEnum,
} from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderStudyRunDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la ejecución. UUID v4 generado automáticamente. Es el id que la UI usa para hacer polling del estado del pipeline.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental. Ordena cronológicamente la cola de ejecuciones y da una referencia legible en depuración.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Símbolo bursátil objetivo del estudio. Texto plano, NO FK a company: el run puede arrancar antes de que la empresa exista en base de datos (la crea el pipeline en la fase de ingesta). La resolución ticker→companyId ocurre dentro del pipeline, no en este esquema. Indexado para listar el histórico de ejecuciones de un ticker.',
  })
  ticker: string;

  @ApiProperty({
    enum: GapFinderStudyRunOriginEnum,
    description:
      "Qué disparó el estudio. MANUAL: lanzado a mano por el usuario. IDEA: derivado del triaje de una investment-idea. SPECIAL_SITUATION: disparado por la detección de una situación especial (spin-off, 13D...). REQUARTERLY: re-estudio periódico programado tras resultados trimestrales. Valores UPPERCASE por convención (D3); los literales lowercase del PRD ('manual' | 'idea' | 'special_situation' | 'requarterly') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). Obligatorio: todo run declara su motivo.",
  })
  origin: GapFinderStudyRunOriginEnum;

  @ApiProperty({
    type: String,
    description:
      'Nota libre con el porqué del estudio ("compra nueva en dataroma", "el sector ha corregido un 20%"). Contexto para el histórico: la cabecera del informe la muestra junto al origen para que, meses después, se recuerde qué motivó el análisis. NULL si no se aportó.',
  })
  note?: string;

  @ApiProperty({
    enum: GapFinderStudyRunStatusEnum,
    description:
      'Estado de la ejecución en el pipeline. QUEUED: encolada, pendiente de arrancar. RUNNING: en ejecución (ver currentStep). DONE: completada con éxito (studyId rellenado). FAILED: abortada (ver error). Valores UPPERCASE por convención (D3); mapeo lowercase↔UPPERCASE en la frontera n8n (Fase 5). Indexado para los filtros del panel de monitorización (runs en curso, fallos pendientes).',
  })
  status: GapFinderStudyRunStatusEnum;

  @ApiProperty({
    enum: GapFinderStudyRunCurrentStepEnum,
    description:
      "Paso del pipeline en curso cuando status es RUNNING. INGESTION: descarga de fundamentales y datos de mercado. PEERS: construcción/curación del peer group. CALCULATION: baremo y rango de valoración. SENTIMENT: captura de los tres niveles de sentimiento. AI_ANALYSIS: narrativa y tesis sectorial. PERSISTENCE: escritura del snapshot study. NULL cuando el run no está en ejecución (QUEUED, DONE, FAILED). Valores UPPERCASE por D3; los literales españoles del SQL original ('ingesta' | 'peers' | 'calculo' | 'sentimiento' | 'analisis_ia' | 'persistencia') son contrato del webhook n8n y se mapean en esa frontera (Fase 5).",
  })
  currentStep?: GapFinderStudyRunCurrentStepEnum;

  @ApiProperty({
    type: String,
    description:
      'FK al snapshot study resultante. NULL mientras el pipeline no ha terminado (QUEUED, RUNNING) o si falló (FAILED); se rellena en la transición a DONE, en el paso PERSISTENCE. Sin navegación inversa en study (D5): la relación run→study se consulta desde el run.',
    example: '1a2678a4-b8d6-5b17-bf03-b8278d3bce60',
  })
  studyId?: string;

  @ApiProperty({
    type: () => GapFinderStudyDto,
    description: 'GapFinderStudy [input here api field description]',
  })
  study?: GapFinderStudyDto;

  @ApiProperty({
    type: String,
    description:
      'Mensaje o traza del error que abortó la ejecución. NULL salvo en status FAILED. Insumo del diagnóstico manual y del reintento; no se estructura (texto libre) porque las causas posibles abarcan desde APIs caídas hasta validaciones de datos.',
  })
  error?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de arranque del run (encolado). Obligatorio: toda ejecución nace con su marca temporal, base para ordenar la cola y medir duraciones.',
  })
  startedAt: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de finalización (transición a DONE o FAILED). NULL mientras el run sigue en QUEUED o RUNNING. La diferencia finishedAt − startedAt mide la duración total del pipeline.',
  })
  finishedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación (transiciones de status y currentStep durante la ejecución).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica registro activo. Los runs son historial operativo; se conservan para trazabilidad y solo se borran en limpiezas de retención.',
  })
  deletedAt?: string;
}
