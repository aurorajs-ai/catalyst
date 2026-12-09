# Spec Delta

## REMOVED Requirements

### Requirement: The mirror carries no installation-specific iag7 code

**Reason**: catalyst no longer holds any `iag7` code, so nothing can reach the mirror; the guard (`scripts/packager/iag7-exclusion.test.mjs`) is deleted with it.

**Migration**: None. Installation-specific code lives in the installation's own repository.
