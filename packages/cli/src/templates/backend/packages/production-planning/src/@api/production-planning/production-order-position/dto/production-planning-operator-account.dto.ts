import { ApiProperty } from '@nestjs/swagger';

/**
 * REST swagger DTO for the `get-operator-accounts` additionalApi. Mirrors the
 * `ProductionPlanningOperatorAccount` GraphQL type (see the module's `.graphql` schema) —
 * the minimal iam account projection returned by
 * `@bridges/production-planning/operator-account/ports`, NOT the full IamAccount model.
 */
export class ProductionPlanningOperatorAccountDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  username: string;

  @ApiProperty({ nullable: true })
  email: string | null;

  @ApiProperty({ nullable: true })
  name: string | null;

  @ApiProperty({ nullable: true })
  surname: string | null;
}
