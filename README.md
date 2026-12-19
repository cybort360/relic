# RELIC — Every object deserves a museum

Ask a museum object a question and get an exhibition that answers it, with every fact traced to the
museum's record.

A student asks how a Benin royal head ended up in Cleveland. The answer exists, but it sits in a catalogue
record written for specialists. RELIC turns that record into a dated ownership timeline, labels on the photo
and a link to the source. Ask how it was made and the screen changes to fit.

The AI curator chooses and orders real museum components using OpenUI Lang. It does not write arbitrary HTML
or the facts on screen. Built for Burn The Chat, Application track. [DEMO.md](DEMO.md) has the 60-second walkthrough.

## Run locally

Requires Node.js 22+ and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Sample mode works without credentials. Its deterministic
compositions are streamed through the API and parsed/rendered by the real OpenUI runtime;
they are explicitly labelled **Sample curator**, not live AI.

### Enable the actual generative curator

1. Obtain an OpenUI Gateway API key from the OpenUI dashboard. See https://www.openui.com/docs/build-agents/ui-generation.
2. Copy .env.example to .env.local:
   ```sh
   cp .env.example .env.local
   ```
3. Set THESYS_API_KEY to your key and OPENUI_MODEL to a model enabled on your gateway account.
   OPENUI_BASE_URL defaults to https://api.thesys.dev/v1.
4. Restart the server. Enter an artefact, change a lens or ask a curatorial question.
   Successful gateway streams show **Live AI curator**. Use Generated UI to inspect the actual
   OpenUI Lang returned. If a gateway request fails, the application offers an explicit sample option.

The example model ID is configurable; check your account for available models.
Do not commit .env.local. The key stays server-side.

## Implemented

- Search across the Cleveland Museum of Art's open collection. Records are fetched by the server and
  mapped to sourced evidence: descriptions, materials, dimensions and dated ownership histories.
  Only CC0 works with a hosted photo and enough evidence are shown.
- Labelled parts on museum photos. The AI finds where a part is; its text is the exact sentence from the
  museum's record. Labels no sentence supports are dropped.
  Five suggested objects ship with labels checked by eye (`lib/known-labels.ts`), so they appear at once.
- A scroll-through opening: the beetle watch becomes a window onto the 1903 flight. It is drawn on one
  canvas from scroll position alone, and stays still for visitors who prefer reduced motion.
- Editorial gallery with two hand-made exhibitions and five categories.
- Original archive photographs for two sourced exhibitions: Time in Disguise (Met beetle watch)
  and Twelve Seconds (Library of Congress first-flight image).
- Ten registered components: Exhibit, FactCard, FactGrid, Hotspots, Timeline, MaterialGrid,
  Measurements, Relive, SourceDrawer, NextQuestions.
- A photo that moves to whatever the exhibition or visitor is looking at, and tours its details
  while the curator works (held still under reduced motion).
- Follow-up questions written by the curator, shown only when they cite known evidence.
- A real-time replay of the recorded flights, at average speed.
- Streaming OpenUI renderer; differentiated lens and intent requests.
- Clickable image annotation markers, zoom, material selection, expandable timeline,
  unit-consistent distance comparison, accessible evidence drawers and source links.
- Local personal artefact entry (image, type, title, date, origin and owner-supplied account).
- Save, revisit and remove exhibits; JSON museum backup export/import; seeded artefact links.
- Program inspection and download; responsive layout; reduced-motion support.
- Sample mode runs with no account, model key or database. Museum search needs an internet connection.

## Architecture

```
Visitor selects artefact and lens/intent
          |
          v
POST /api/curate  -- validates artefact ID, personal record, payload
          |
          +-- local catalogue: authoritative evidence, not model output
          |
          +-- live: Gateway + generated component prompt
          |   or sample: deterministic sample OpenUI composition
          |
          v
Streaming OpenUI Lang --> OpenUI Renderer --> registered React components
                                                   |
                                      Evidence IDs resolved in local record
```

The library (components/openui.tsx) is the source of truth for schemas and prompt.
npm run generate:prompt regenerates lib/openui-prompt.txt, also automatically on production builds.
The curator receives evidence metadata only, not the image bytes. Labelling a museum search result is a
separate call that sends the museum's public photo and record. Personal photos are never sent to the model. Source URLs
remain in trusted local records. Unknown evidence IDs render no factual content. All personal
information is labelled owner-reported, not documented. The model assigns coordinates
only for museum search results, and the page says so.

## Production build and checks

```sh
npm run typecheck
npm test
npm run build
npm start
```

For UI tests:
```sh
npx playwright install chromium
npm run test:e2e
```
You can use a preinstalled Chromium with CHROMIUM_PATH=/path/to/chromium npm run test:e2e.
End-to-end tests expect sample mode (unset THESYS_API_KEY).

## Deployment

Import the repository into Vercel as Next.js; configure THESYS_API_KEY and OPENUI_MODEL
as server-side environment variables. For a private demonstration a local run is sufficient.
A per-process live request ceiling defaults to 12 calls/minute. For public deployment add authentication or distributed rate limits, spending limits and abuse protection
to the live curator endpoint; do not expose an unrestricted paid model key.

## Scope and privacy

No accounts, server-side database, public publishing service, generated scene reconstructions,
or automated visual recognition. Personal artefacts live in browser localStorage; storage
limits can be reached, so export a backup. Museum search terms are sent to the app server and on to the
Cleveland Museum of Art; its photos load directly from its image host. Personal text is sent to the app server and, if
configured, to the model provider. Personal image data stays in the browser. Sharing seeded
links regenerates a lens, rather than publishing an immutable live-generated exhibition;
personal exhibitions are downloadable files, not public cloud links.

The Archive, Memory and Heritage categories use the personal artefact record flow rather than
specialised archival transcription or automated provenance verification. RELIC is a complete
hackathon product candidate, not a fully production-hardened cultural institution platform.

## Design

Parchment for reading and near-black for display, with gold rules. `app/globals.css` defines both as one set
of tokens; anything inside a night scope redefines them. Type is Sorts Mill Goudy, with EB Garamond for digits
and for letters Goudy lacks, such as Ọ and Ẹ. Both are SIL Open Font License and served from this site; the
build downloads them from Google Fonts. The paper texture was generated for this project.

## Image sources

Search results: The Cleveland Museum of Art Open Access, CC0, https://www.clevelandart.org/open-access.
These load from the museum, except five suggested objects bundled unmodified in `public/artefacts/cma-*.jpg`
(accession numbers 1938.6, 1995.23, 1995.22, 1992.70 and 1940.228). The two below are also bundled.
The photographs are unmodified; `beetle-cutout.webp` is the Met photograph with its backdrop removed.

- The Metropolitan Museum of Art, Watch in the form of a beetle, Swiss, c. 1850–60,
  object 17.101.55, bequest of Laura Frances Hearn, 1917. Public domain.
  https://www.metmuseum.org/art/collection/search/193392
  Image: https://collectionapi.metmuseum.org/api/collection/v1/iiif/193392/466376/main-image
- Library of Congress Prints and Photographs Division, First flight, December 17, 1903,
  LC-DIG-ppprs-00626, no known publication restrictions.
  https://www.loc.gov/pictures/item/00652085/
  Image: https://tile.loc.gov/storage-services/service/pnp/ppprs/00600/00626v.jpg
- Context and comparison: https://www.loc.gov/item/today-in-history/december-17/

See DEMO.md for the recording and submission checklist.
