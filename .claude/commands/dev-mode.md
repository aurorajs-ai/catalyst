Switch the development mode. Usage: /dev-mode framework or /dev-mode solution

Valid values: "framework" or "solution" (case-insensitive).

If $ARGUMENTS is empty or invalid, read the current mode from ~/.aurora-dev-mode and report it without changing anything.

If valid:
1. Write the mode ("Framework" or "Solution") to .aurora-dev-mode in the project root
2. Confirm the switch with a one-line message

The mode file lives at the project root (.aurora-dev-mode), not in the user home directory.
See the "Development Modes" section in CLAUDE.md for the full description of each mode.
