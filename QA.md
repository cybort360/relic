# RELIC QA — 19 December 2026

## Verified in this environment

- Production Next.js build: PASS.
- TypeScript check: PASS.
- Automated unit and API tests: 36 passed, 0 failed.
  - archival record schema and evidence references
  - different lenses and intent produce different sample layouts
  - artifact-specific composition
  - personal record cannot claim source verification
  - image allowlist
  - prompt component schema
  - actual OpenUI parser accepts all ten flagship lens combinations
  - streamed API sample mode and unknown artifact validation
  - layouts with no known evidence are rejected instead of rendering blank
  - live route against a local mock OpenAI-compatible SSE gateway (no actual model call)
- Playwright browser tests with Chromium: 14 passed, 0 failed.
  - gallery, streamed exhibit, lens change, marker, source drawer, save and reload
  - First Flight, code inspection and mobile overflow check
  - personal image upload and owner-reported evidence
  - blank live layout shows an error and the sample option (stubbed response)
  - personal exhibition export imports into a fresh browser profile
  - photo camera, tappable questions, waiting tour (and reduced motion), real-time flight replay
  - scroll-through opening, and its still version for reduced motion
  - labelled parts on museum objects, and exhibitions that carry on without them
  - museum search, empty and error states, save, return and shared link (stubbed museum responses)
- Visual review: screenshots of gallery, watch, flight and 390px mobile exhibit saved
  in screenshots/. No page errors reported during capture.

## Live curator check (manual, real Gateway)

Model google/gemini-4-hydrogen-free, before NextQuestions and Relive were added: all five lenses plus one typed question on
both artefacts, run twice (24 calls). Every response was a renderable exhibition with only known
evidence IDs, and no two lenses on the same artefact returned the same layout. Responses took
about 5-14 seconds.

After they were added: six exhibitions in the browser (five on the two artefacts, one personal). All
rendered without errors, every artefact layout offered three questions citing known facts, and both
flight layouts included the replay. Responses took about 8-19 seconds.

Photo labels, real service: six objects took about 12-27 seconds each. Five gained 3-5 labels; the Van Gogh
portrait gained none because its record mentions no visible part. Labels were first drawn off-centre on tall photos;
the frame now fits the photo, and a browser test measures it.

Labels now use low reasoning effort: 7.6 seconds against 18.8 on the same photo, with matching placement.
That was measured on one object; the daily free limit ended the test before others could be tried.

Museum search, real service: eight searches took about 2-4 seconds. Five exhibitions on three real
objects (a Benin commemorative head, Van Gogh's Adeline Ravoux, a Yoruba diviner's necklace) all
rendered with known evidence IDs, in about 12-18 seconds.

Exhibitions now use low reasoning effort too. Five requests on four objects, run both ways: 4.4-5.6 seconds
against 12.2-17.9. All ten rendered with only known evidence IDs, and the layouts were of similar quality.

## Important unverified items

Paid models and sustained rate limits have not been tested. Live layouts
vary between runs and were checked on one free model only. Sample mode uses real OpenUI renderers but is
deterministic, not AI. No cloud deployment or hackathon submission has been performed.
Full-museum export and link sharing are implemented but not included in the automated
browser checks above. Public deployment requires further abuse prevention and accessibility
review.

## Reproduce

npm ci
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
