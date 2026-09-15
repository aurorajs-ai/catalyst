/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingCycleDto } from '@api/biller/billing-cycle';
import { BillerBillingRunStageDto } from '@api/biller/billing-run-stage';
import { BillerBillingRunStateEnum } from '@api/graphql';
import { IamAccountDto } from '@api/iam/account';
import { ApiProperty } from '@nestjs/swagger';

export class BillerBillingRunDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the billing run. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the billing run, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'The period being billed, in AAAAMM format. Several runs of the same period can exist over time, at most one of them vigent. Read-only: only the launch handler (`BillerLaunchBillingRunBillingRunHandler`) writes it, once, when the run is created.',
  })
  period: string;

  @ApiProperty({
    type: String,
    description:
      'The billing cycle the run was launched for, resolved against the cycle master rather than matched by a free code. The `CYCLE` stage selects exactly the customers whose own `billingCycleId` equals this one. Read-only: only the launch handler (`BillerLaunchBillingRunBillingRunHandler`) writes it, once, when the run is created.',
    example: 'c79fea05-3dcc-5077-87fe-030faff5266d',
  })
  billingCycleId: string;

  @ApiProperty({
    type: () => BillerBillingCycleDto,
    description: 'BillerBillingCycle [input here api field description]',
  })
  billingCycle?: BillerBillingCycleDto;

  @ApiProperty({
    type: String,
    description:
      "Carries this run's reservation of the period-and-cycle pair, in AAAAMM format. Filled by the launch handler in the same transaction that creates the run; emptying it (on failure or cancellation) releases the pair for a new launch. The composite unique index over (`reservedPeriod`, `billingCycleId`) is what makes the one-vigent-run-per-pair invariant true under a race — it MUST keep the database's default NULLS DISTINCT semantics, so released runs of the same pair never collide with each other.",
  })
  reservedPeriod?: string;

  @ApiProperty({
    enum: BillerBillingRunStateEnum,
    description:
      "Current step of the run's state machine, moving forward through validation and execution to a terminal outcome. A terminal state never moves again. Read-only: only internal backend flows advance it — the launch handler sets it to CREATED, `BillerBillingRunRollupService` moves it through COMPLETED / COMPLETED_WITH_ERRORS / FAILED, and the cancel handler sets it to CANCELLED.",
  })
  state: BillerBillingRunStateEnum;

  @ApiProperty({
    type: String,
    description:
      'The account that launched this run, resolved from the authenticated principal at launch time rather than from client input. Read-only: only the launch handler (`BillerLaunchBillingRunBillingRunHandler`) writes it, once, from the authenticated account resolved via `@CurrentAccount()`.',
    example: '10f70793-8c49-5367-9e69-1a7503880c45',
  })
  launchedByAccountId: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  launchedByAccount?: IamAccountDto;

  @ApiProperty({
    type: Number,
    description:
      "Count of customers selected by the run's cycle stage. Read-only: only the backend's own workers advance this value as the run progresses.",
  })
  customersTotal: number;

  @ApiProperty({
    type: Number,
    description:
      "Count of customers the run has finished processing without error, whether or not each one produced an invoice. Read-only: only the backend's own workers advance this value.",
  })
  customersOk: number;

  @ApiProperty({
    type: Number,
    description:
      "Count of customers whose job exhausted every retry and was recorded as an error. Read-only: only the backend's own workers advance this value.",
  })
  customersFailed: number;

  @ApiProperty({
    type: Number,
    description:
      "Count of invoices the run has produced so far, distinct from customersOk because a customer with nothing to bill is processed without ever producing an invoice. Read-only: only the backend's own workers advance this value.",
  })
  invoicesCreated: number;

  @ApiProperty({
    type: Object,
    description:
      'Snapshot of the billing parameters read from runtime configuration at launch, frozen for the lifetime of the run so every customer computes under the same rules even if an operator edits a parameter mid-run. Read-only: only the launch handler ever writes it, once, at creation.',
  })
  parameters: any;

  @ApiProperty({
    type: String,
    description:
      'Reason the run moved to FAILED, naming the missing parameter or the validation that could not pass. Null for a run that never failed. Read-only: only `BillerBillingRunRollupService.failRun` writes it.',
  })
  failureReason?: string;

  @ApiProperty({
    type: String,
    description:
      'When the run left CREATED and its validation stage began. Null until then. Read-only: only the launch handler (`BillerLaunchBillingRunBillingRunHandler`) writes it, once, when the run is created.',
  })
  startedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'When the run reached a completed outcome, successful or with errors. Null while the run is still in progress. Read-only: only `BillerBillingRunRollupService` writes it, when the run finalizes (`finalizeIfFullyClosed`) or fails (`failRun`).',
  })
  finishedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'When the run was moved to CANCELLED by the deletion of its period. Null for a run that was never cancelled. Read-only: only the cancel handler (`BillerCancelBillingRunBillingRunHandler`) writes it.',
  })
  cancelledAt?: string;

  @ApiProperty({
    type: () => [BillerBillingRunStageDto],
    description:
      "The stage rows this run has produced so far, one per stage already started. Navigation only, managed from the run's own stepper.",
  })
  stages?: BillerBillingRunStageDto[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the billing run record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the billing run record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
