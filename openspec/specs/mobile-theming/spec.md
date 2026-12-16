# mobile-theming Specification

## Purpose

Lets each project give its mobile application the look of its brand by choosing a palette and a style in its configuration, without changing the components of the framework.

## Requirements

### Requirement: Palette and style are independent choices
A project SHALL select one palette (colours and fonts) and one style (shape) in its configuration. Any palette MUST work with any style.

#### Scenario: Change only the style
- **WHEN** a project changes its style and keeps its palette
- **THEN** radius, height, border and shadow change and the colours do not

#### Scenario: Change only the palette
- **WHEN** a project changes its palette and keeps its style
- **THEN** colours and fonts change and the shape does not

#### Scenario: Unknown identifier
- **WHEN** the configuration names a palette or a style that does not exist
- **THEN** the build fails and names the invalid value

### Requirement: A style covers the interactive components
A style SHALL define the shape of buttons, inputs, selects, cards, dialogs, sheets and list items through named tokens, and components MUST NOT fix those values themselves.

#### Scenario: Two example styles
- **WHEN** the reference process is shown with each of the two example styles
- **THEN** every listed component changes shape and no screen is edited

### Requirement: Web palettes are reusable
The system SHALL generate the mobile palette from the palette of the web application, so one brand definition serves both.

#### Scenario: Shared brand
- **WHEN** a web palette is converted for mobile
- **THEN** the primary, surface, text, border and destructive colours match in light and dark mode

#### Scenario: Stale generated palette
- **WHEN** a web palette changes and the mobile palette is not regenerated
- **THEN** an automated check fails

### Requirement: The look is the same on Android and iOS
The same project SHALL show the same component shapes on both platforms, while keeping the back gesture that iOS users expect.

#### Scenario: Same screen on both platforms
- **WHEN** the same screen is shown on Android and on iOS
- **THEN** buttons, inputs and cards have the same shape

#### Scenario: Back gesture on iOS
- **WHEN** an iOS user swipes from the left edge on a pushed screen
- **THEN** the application goes back

### Requirement: Themes stay usable
Every shipped combination MUST keep interactive targets of at least 44 by 44 points and text contrast of at least 4.5:1, and MUST NOT depend on the network for its fonts: a font comes from the application package, or the palette falls back to a font of the system.

#### Scenario: Start without connection
- **WHEN** the application starts for the first time without connection
- **THEN** it shows the fonts of the palette

#### Scenario: The font of the palette is not packaged
- **WHEN** a palette names a font that the application package does not contain, as the SAP palettes do with "72"
- **THEN** the text uses the next font of the list that the system has, as in the web application
