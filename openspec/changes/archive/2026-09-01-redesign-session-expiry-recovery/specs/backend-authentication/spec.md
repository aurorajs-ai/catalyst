## ADDED Requirements

### Requirement: A disabled-issuance refusal is signalled by a typed error at every signing entry point

`JwtSignerAdapter` SHALL refuse token issuance with a TYPED error — distinct from the errors raised by a genuine signing failure — from EVERY signing entry point, not only from `signAccess`. The refusal states a MODE LIMITATION, and a caller must be able to tell it apart from a key-, payload- or library-level failure in order to react correctly. Today that distinction rests on the error MESSAGE alone, which any caller must parse and any refactor can reproduce by accident, so the contract SHALL be carried by the error TYPE.

The typed contract SHALL be asserted by the tests at the PRODUCING end, by the error's class and not by a match on its message. A message assertion does not hold this contract: the typed error reproduces the previous untyped message byte for byte, so replacing the typed throw with an untyped one leaves such a test green and silently removes the guarantee. This requirement therefore constrains the assertions as well as the implementation — a contract nothing can fail to uphold is not a contract.

Leaving any signing entry point untyped SHALL be treated as a violation of this requirement, because a caller that must handle one entry point by type and another by message has no uniform way to recognize the same refusal.

#### Scenario: Every signing entry point refuses with the typed error

- **WHEN** code resolves `JWT_SIGNER` and calls any signing entry point while the active mode disables token issuance
- **THEN** the rejection is an instance of the disabled-issuance error type
- **AND** the message continues to state that token issuance is disabled and to name the active mode

#### Scenario: A revert to an untyped error fails the tests

- **WHEN** a signing entry point is changed to throw an untyped error carrying the same message
- **THEN** the test suite fails, because the assertion is on the error's class rather than on its message

#### Scenario: A genuine signing failure is distinguishable from the refusal

- **WHEN** a signing call fails for a reason unrelated to the active mode
- **THEN** the raised error is NOT an instance of the disabled-issuance error type
