# Spec Delta

## MODIFIED Requirements

### Requirement: Automatic SDD execution mode in headless

The system SHALL run the headless orchestrator's SDD workflow in automatic mode, skipping the
interactive-vs-automatic question that an interactive session asks.

#### Scenario: A headless SDD task never asks for a mode

- **WHEN** a headless orchestrator begins SDD execution (`/openspec-explore`/`/openspec-propose`/
  `/openspec-apply-change`) on a dispatched task
- **THEN** it proceeds directly in automatic mode without prompting for interactive-vs-automatic
