## MODIFIED Requirements

### Requirement: Line taxes are chosen from the purchase tax catalog and their amounts are derived

Each line SHALL carry its taxes through a multiple selector fed by the active purchase-side taxes of
the country of the invoice's legal entity. The selector SHALL group its options by the fiscal tax
group of each catalog tax, with the group name as read from the catalog as the section header; the
frontend SHALL NOT map tax categories or codes to groups on its own. The groups SHALL be ordered by
the creation order of the tax group in the catalog, and the options inside a group by percentage
ascending, then by name. Each option SHALL show the catalog tax name only, without appending its
percentage. A tax read by the extraction that matches no catalog entry SHALL be shown as unmatched
and SHALL be removable. The amount of every line tax SHALL be derived as the line amount × the tax
percentage, rounded to cents, and stored; it SHALL never be editable. The client SHALL send only
which taxes a line carries, never their percentage or amount.

#### Scenario: Selecting a tax derives its amount

- **WHEN** the reviewer adds VAT 21 % to a line of amount 100
- **THEN** the line tax shows and stores an amount of 21.00

#### Scenario: Unmatched read tax

- **WHEN** a line carries a tax read by the extraction with no catalog entry
- **THEN** it is shown as unmatched and the reviewer can remove it or keep it

#### Scenario: Options are grouped by fiscal tax group

- **WHEN** the purchase catalog of the legal entity's country has VAT, IGIC, withholding and other taxes, and the reviewer opens the tax selector of a line
- **THEN** the options appear under one header per tax group, each header showing the group name stored in the catalog, and every withholding appears under the withholding group header

#### Scenario: Group and option order

- **WHEN** the catalog has the groups VAT and Withholdings, created in that order, and the withholding group holds IRPF 15 %, IRPF 1 % and IRPF 7 %
- **THEN** the VAT group comes before the Withholdings group, and inside it the options read IRPF 1 %, IRPF 7 %, IRPF 15 %

#### Scenario: A renamed group shows its new name

- **WHEN** the client renames the tax group "Withholdings" to "Retenciones" in the fiscal catalog
- **THEN** the selector header reads "Retenciones" with no frontend change

#### Scenario: The option label is the catalog name only

- **WHEN** the catalog tax is named "ES — IRPF 15% (purchases)" with percentage 15
- **THEN** its option reads "ES — IRPF 15% (purchases)", not "ES — IRPF 15% (purchases) (15%)"

### Requirement: The total is derived and stored, and a mismatch with the read total only warns

The header subtotal (taxable base) SHALL be derived as the sum of the line amounts, excluding the
lines that carry a tax of category `PASS_THROUGH` (a pass-through expense); the breakdown row of a
`PASS_THROUGH` tax SHALL have amount = its base and SHALL add to the total (base + VAT − withholdings
+ pass-through = total, PRD F6). The total SHALL be derived as the subtotal plus the signed breakdown
rows, each row signed by its base as the total check of the tax validation signs it (the rule that
replaces BR-BPP-PURCHASE-INVOICE-HEADER-012): a tax contributes `sign(base) × |amount|` and a
withholding `−sign(base) × |amount|`, so a withholding subtracts on an invoice and adds on a credit
note. The total SHALL be shown live as one figure, never editable, and stored by the save in
`totalAmount` like the subtotal and the tax amount. The total read by the extraction SHALL stay only
in `extractedData.header.totalAmount`. When the derived total differs from that read total beyond
the legal entity's `totalAmountTolerance`, the screen SHALL show a non-blocking
`TOTAL_AMOUNT_MISMATCH` warning naming both figures, and the save SHALL be allowed. An invoice
without snapshot has no read total and raises no total warning; the comparison SHALL NEVER use the
stored `totalAmount`, which a save overwrites.

#### Scenario: Totals add up

- **WHEN** lines sum 100, VAT 21 % amounts 21 and the read total is 121
- **THEN** the total is 121.00 and no total warning is shown

#### Scenario: Totals do not add up

- **WHEN** the read total is 130 for the same invoice
- **THEN** the total shows 121.00 (one figure), a warning names expected 121.00 and read 130.00, the save is allowed and stores 121 as the total

#### Scenario: A manual amount changes the total

- **WHEN** the switch is manual and the reviewer types 25.00 instead of 21.00 for the VAT row
- **THEN** the tax amount is 25.00 and the total is 125.00 live, and the save stores both

#### Scenario: Switching manual off recomputes amounts and total

- **WHEN** the reviewer switches the amounts back to automatic after typing a manual one
- **THEN** every breakdown amount returns to base × percentage and the total follows

#### Scenario: Invoice without snapshot

- **WHEN** the invoice has no `extractedData`
- **THEN** the total is derived and no `TOTAL_AMOUNT_MISMATCH` warning is raised

#### Scenario: A credit line with VAT and a withholding

- **WHEN** a line of amount −100 carries VAT 21 % and IRPF 15 %, the switch is automatic and the read total is −106
- **THEN** the tax amount is −6.00, the total is −106.00 and no total warning is shown

#### Scenario: A credit line inside an invoice

- **WHEN** an invoice has a line of 100 and a credit line of −13.18, both carrying the same VAT 10 %, in automatic mode
- **THEN** the VAT breakdown row has base 86.82 and amount 8.68, and the total is 95.50
