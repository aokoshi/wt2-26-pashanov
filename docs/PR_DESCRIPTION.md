# Pull request

**Title:** Complete A1 Pokémon Team Builder variant

**Base:** `main`

**Compare:** `a1`

**Pull request:** https://github.com/aokoshi/wt2-26-pashanov/pull/1

## Description

Implements the assignment's Pokémon damage calculator custom variant using Node's built-in HTTP server.

- Replaces the old calculator fields with level, move power, attack, defense, move type, one or two defender types, STAB, and critical-hit inputs.
- Adds the 18-type matchup chart, dual-type multipliers, effectiveness categories, and the specified min/max damage calculation.
- Validates all submitted fields together, limits request bodies to 10 KB, and returns field-specific 400 responses.
- Keeps JSON history writes asynchronous and serialized, preserves the student seed record, and provides history JSON and CSV routes.
- Updates the responsive interface, README, `.env.example`, `AI_USAGE.md`, screenshots, and an importable Postman collection.

## Verification

- `npm test` — 48 tests passed on Node.js 26.13.1.
- Manual screenshot previews cover the form, result, validation, and mobile layout.
- Import `docs/postman/WT2-A1-Pokemon-Team-Builder.postman_collection.json` to exercise successful and invalid calculator API requests.

## Reviewer checklist

- Confirm the custom formula and type chart against the variant card.
- Confirm the seed record remains in `data/history.json`.
- Before LMS upload, replace the archived, previous-version Postman screenshot with a current Postman GUI capture.
