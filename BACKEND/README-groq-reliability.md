# Groq reliability — review checklist

- Keep GPT-OSS 20B, low reasoning, strict schemas for exercises and repair. Plafonds per request: 4000 exercises, 3000 lesson/story, 1500 placement/explanation/guided oral. These are provisional.
- One provider retry on JSON failure or short Retry-After (<= 3 s); schema-based retries retain strict mode, while legacy JSON-object calls may retry without response_format on json_validate_failed; a longer 429 goes to existing fallback. One content-level repair may also occur. Do not interpret the token ceiling as a guaranteed cost.
- Exercise answer positions are balanced after validation without changing option IDs or the answer key.
- For the real Adventurer comparative objective, a deterministic grammar-format check rejects ambiguous options and answer leakage. Curated French comparative fallback is formative only (not mastery evidence); other contexts retain existing scope checks. This is not a general semantic correctness guarantee or a full fallback catalogue.
- Before merge: npm ci; npm test; run node test-groq-exercises.js once with local credentials (never commit .env); test course/exercises in production-like app; verify actual usage and 429 behavior. Review quality for all worlds/levels and languages. Do not enable AI_ASSESSMENT_ENABLED as part of this change.

- Follow-up after live tests: only base adjective and superlative are accepted as comparative distractors. Alternative `more + adjective` forms must not be treated as wrong; subjective adjectives such as friendly are excluded from the targeted validator. This checks grammar form, not every factual claim or difficulty label.

- Follow-up on combined duplicate/difficulty failure: repair targets include all off-plan questions when a duplicate triggers targeted repair; replacement difficulty comes from the requested plan, not the rejected AI content. Homogeneous plans constrain the schema enum for initial generation and repair. The backend still validates the output; this does not certify actual cognitive difficulty.

- Comparative mission only: Groq selects among approved distinct animal-comparison stems; the backend rejects unlisted stems and supplies editorial grammar explanations in the four supported helper languages. This deliberately trades unlimited novelty for reliability. It does not validate the entire lesson or certify cognitive difficulty. Existing formative fallback remains available in French.


## Live non-regression smoke test
From BACKEND: `node test-ai-regression.js` (real Groq calls using local .env; no MySQL, accounts or audio). Eight scenarios across six features: placement, lesson, grammar and vocabulary exercises, story, explanation, two guided oral outcomes. A 20-second pause separates scenarios. PASS = real validated AI result; FALLBACK is explicitly not a live AI pass; FAIL = failed validation/service. Exit status 1 for any non-PASS. `--only=placement,story` selects scenarios; `--details` prints full synthetic results; `--dry-run` validates fixtures offline and is included in npm test. The script cannot certify pedagogical correctness or production deployment.
