## MODIFIED Requirements

### Requirement: A charge records whether it has been billed

A charge SHALL expose a nullable `billedAt` timestamp that is null while the charge is pending and set once a billing run has taken it into an invoice, and no client SHALL be able to set or change that value; cancelling the run that consumed a charge SHALL return that charge to pending.

Returning a consumed charge to pending is what makes the deletion of a month a true reversal: the next
run for the same period picks the charge up again and reproduces the same invoice.

#### Scenario: A newly issued charge is pending

- **WHEN** an operator issues a charge from the panel
- **THEN** `billedAt` is null on the created record

#### Scenario: A client cannot forge the billed marker

- **WHEN** a create or update payload carries `billedAt`
- **THEN** the write is rejected naming that field, because only the backend may set it

#### Scenario: A billing run marks a charge as billed

- **WHEN** a billing run takes a pending charge into the invoice of its period
- **THEN** `billedAt` is set on that charge, so a later run for another period does not bill it again

#### Scenario: Cancelling the run returns the charge to pending

- **WHEN** the billing of a period is deleted and its run moves to cancelled
- **THEN** every charge that run had marked as billed is pending again, with `billedAt` null
