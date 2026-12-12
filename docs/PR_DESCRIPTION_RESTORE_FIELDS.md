# Restore manual damage calculator inputs

## Summary

- Restore the calculator fields for attacker and defender levels, Attack, Defense, move power, defender HP, type effectiveness, STAB, and critical hit.
- Restore the previous damage-range formula and separate defender-level calculation in the Pokédex picker.
- Validate invalid defender levels and update CSV, Postman, README, report, and defense notes.

## Verification

- `git diff --check` is clean.
- Postman collection JSON parses successfully.
- The test suite was not run for this change.
