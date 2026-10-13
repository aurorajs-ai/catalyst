# multiple-search-select Specification

## Purpose
Defines the shared synchronous multi-select `au-multiple-search-select`: its optional grouping of
options under section headers, and the guarantee that a usage without groups keeps rendering and
emitting exactly as before.

## Requirements

### Requirement: Options MAY declare a group and are then rendered under group headers

`au-multiple-search-select` SHALL accept, on each option, an optional group name. When at least one
option of the `options` input declares a group, the open list SHALL render one section per distinct
group name, headed by that name, in the order in which each group first appears in `options`; inside
a section the options SHALL keep their order in `options`. Options without a group SHALL render
first, in a section without header. The sections SHALL be built on the Spartan combobox group and
label primitives, so the group is exposed to assistive technology as a labelled group. Filtering by
the typed text SHALL keep working across groups, and a section whose options are all filtered out
SHALL be hidden with its header. The selected values, the emitted `value`, the chips and the `touch`
output SHALL NOT depend on the groups.

#### Scenario: Grouped options render under their headers

- **WHEN** the options are VAT 21 (group "VAT"), IRPF 15 (group "Withholdings") and VAT 10 (group "VAT"), in that order
- **THEN** the list shows the header "VAT" with VAT 21 and VAT 10, then the header "Withholdings" with IRPF 15

#### Scenario: Filtering hides an emptied group

- **WHEN** the user types "IRPF" in the grouped selector above
- **THEN** only the "Withholdings" section and its IRPF 15 option remain visible

#### Scenario: Selection is independent of groups

- **WHEN** the user picks IRPF 15 and VAT 10 in the grouped selector
- **THEN** the component emits the ids of both options, as it does without groups

### Requirement: A usage without groups renders and emits exactly as before

The component SHALL render the flat option list when no option declares a group, with no section
header and no extra wrapper, and SHALL keep its inputs, outputs, emitted values, chips
and empty message unchanged, so every existing usage behaves as before this change. The component
story SHALL document the grouped usage next to the existing ones.

#### Scenario: Ungrouped options keep the flat list

- **WHEN** the options declare no group
- **THEN** the open list contains the options directly, with no group header rendered

#### Scenario: Existing behaviour is unchanged

- **WHEN** an existing usage binds `value`, `options`, `placeholder`, `disabled` and `emptyMessage` with ungrouped options
- **THEN** the selected options, the emitted ids on selection, the empty message and the `touch` emission on close are the same as before this change
