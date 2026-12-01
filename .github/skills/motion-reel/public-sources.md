# Facts and cutouts from public sources

Use this when a video is built on a real event (an outage, a launch, a
post-mortem, a news story) or makes a factual claim the viewer might doubt.
Story-led reels anchored in a real, sourced incident hold attention far
better than abstract ones, and an on-screen cutout of the source is what
makes the viewer believe the claim.

## When a video needs them

| Video kind | Facts | Cutouts on screen |
|---|---|---|
| Concept explainer (load balancer, caching) | Docs-level claims, sourced in `sources` | Optional; usually none |
| "Design X" interview long-form | Numbers marked as assumed or illustrative | None, or one for a public number (e.g. a company's own blog) |
| Real incident / news-jack / story | Every date, number and quote sourced | Yes: 2–6 short cutouts at the moments they prove |

## 1. Collect the facts

- Prefer primary sources: the company's post-incident review, engineering
  blog, status page, official docs, papers and talks. Use reputable news for
  context and for what users experienced.
- Every claim goes into the reel's `sources` array:
  `{ "title": "...", "url": "...", "supports": "the exact claim it backs" }`.
  If a number cannot be sourced, leave it out or say it is an estimate on
  screen ("ASSUMED", "ILLUSTRATIVE"). Never round a number up.
- Keep dates, units and time zones exactly as the source states them.
- Write the limitation where the simple version would mislead ("about",
  "reported", "according to the company").

## 2. Capture the cutout

```sh
npm run proof -- <slug> <name> <url> --text "exact phrase from the page"
npm run proof -- <slug> <name> <url> --selector "h1"
npm run proof -- <slug> <name> <url>                  # top of the page
```

- Saves a 2× PNG of the smallest block (paragraph, heading, list item,
  quote, table cell) that contains the phrase to
  `public/proof/<slug>/<name>.png`, with `--pad` px of margin (default 12).
- Logs the URL, page title, phrase and capture time to
  `public/proof/<slug>/sources.json`. Copy the URL into the reel's
  `sources` too.
- If a cookie banner or paywall covers the text, capture from the primary
  source or an archived copy instead; do not click through consent dialogs
  in scripts. Never capture pages behind a login or anything with personal
  data of private individuals.
- Need a tighter crop? Crop the saved PNG (keep at least the full sentence)
  and save it as `<name>-crop.png`.
- `public/proof/` is git-ignored: these are third-party screenshots used
  as short, credited excerpts in the video; they are not redistributed in
  this repository.

## 3. Put it in the video

**9:16 story reels: `ProofCard`** (`src/motion/Story.tsx`, styles
`.oc-proof` in `src/openclawMotion.css`):

```tsx
<ProofCard t={t} at={c.update + .3} until={c.file - .1}
  src="/proof/<slug>/pir-time-crop.png" credit="Company · Post Incident Review"
  mark={[9, 58, 97, 97]} y={720} />
```

- `at`/`until` come from caption cues: the card lands right after the voice
  says the claim and leaves before the next idea.
- `mark` is the red highlight box in percent of the image
  (`[left, top, right, bottom]`); it draws on after the card lands. Mark the
  exact words that prove the spoken line.
- `credit` = publisher · date (or document name). It is always visible.

**16:9 long-form:** the same `ProofCard` with `x` and `width`, usually the
left half while the diagram stays on the right:
`<ProofCard … x={90} y={200} width={820} tilt={-1} />`. Import
`./openclawMotion.css` in the frame for the card styles.

**Frame-0 news hook:** `NewsHook` (`src/motion/NewsHook.tsx`) takes a
`proof` inset: either an image the creator has rights to or a sourced
stat (`{ stat: "8.5M", label: "Windows PCs", credit: "Microsoft" }`).

**Supporting overlays** in `Story.tsx`: `Dateline` (place/date chip as the
story moves) and `Count` (counter that rolls up to a sourced number).

## 4. Rules for using third-party material

- Short excerpt only: a headline or one or two sentences, never a full
  article or a page of text. Commentary and explanation must be the point of
  the shot.
- Always credit on screen (publisher and date) and list the URL in the
  video description's references where the platform allows it.
- No logos used as decoration, no brand marks on original props, no
  photos of people unless the creator has the rights.
- Never edit the captured text. If you highlight, highlight; do not
  re-type or "clean up" a quote.
- Re-check each fact against the cutout before rendering: the spoken line,
  the caption and the highlighted words must say the same thing.
