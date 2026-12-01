# Long-form videos and 2D animated visuals

Motion Studio now makes three kinds of video. Pick one before writing the script:

| Format | Frame | Length | Beats | Voice | Typical visual |
|---|---|---|---|---|---|
| `short` | 1080×1920 (9:16) | 15–90 s | ≤ 18 | Hinglish (`hi-IN`) | 3D scene or 2D diagram |
| `explainer` | 1080×1920 (9:16) | 90–120 s | ≤ 18 | Hinglish (`hi-IN`) | 3D scene |
| `long` | 1920×1080 (16:9) | 4–10 min | ≤ 60 | English (`en-IN`) or Hinglish | 2D whiteboard |

Reference implementations:

| Kind | Reel JSON | Frame + model |
|---|---|---|
| Long-form, interview "Design X" | `netflix-design`, `uber-design` | `NetflixFrame.tsx` + `netflixModel.ts`, `UberDesignFrame.tsx` + `uberDesignModel.ts` |
| Long-form, course intro (one app grows) | `hld-intro` | `HldIntroFrame.tsx` + `hldIntroModel.ts` |
| Long-form, real-incident story (3D + overlays) | `notification-system` | `NotifyLongFrame.tsx` + `NotifyLongScene.ts` + `notifyLongModel.ts` |
| 2D Short (9:16 diagram) | `rate-limiter`, `load-balancer`, `blinkit-hld`, `bms-hld`, `ig-feed`, `uber-geo` | `RateLimiterFrame.tsx`, `BlinkitHldFrame.tsx`, … |

## What `format: "long"` changes

- `frameSize("long")` is 1920×1080. `render.ts`, `stills.ts` and `assertExport`
  read it, so the viewport, export and ffprobe check all follow the format.
- `<body class="wide">` is set for long reels; `longform.css` holds the 16:9
  overlays: `.lf-crumb` (step breadcrumb), `.lf-brand`, `.lf-chapter`
  (full-screen chapter card), `.lf-title`, `.lf-panel` (side panel, overflow-
  checked once `data-settled`).
- Up to 60 beats, up to 20 s each; total 240–600 s.
- `voice.language: "en-IN"` makes Sarvam speak English and `voice/align.py`
  align in English. Write `speech` in plain English (numbers as words) and keep
  `captionSegments` identical in spirit to the speech. Hinglish stays `hi-IN`.
- The Sarvam request cap is 60 for long reels (one request per beat). It is
  still bounded and has no retries; confirm the credit cost before voicing.
- For 3D long-form, pass the size to `createStudio(canvas, 1920, 1080)` and
  `createCamera(fov, 1920 / 1080)`.

## Suggest 2D visuals before building (required step)

After the script is approved (or together with it), **propose the visuals
beat by beat** and get a yes before writing frame code. The suggestion is a
table, one row per beat or caption segment:

| Beat | Spoken words that trigger it | 2D scene | What animates | On-screen label | SFX |
|---|---|---|---|---|---|
| lb1 | "put a load balancer in front" | `arch` (growing architecture) | LB box pops in, one request dot fans out to 3 servers | Load balancer | pop, whoosh |
| cache2 | "check the cache first" | `cacheaside` | dot hits cache (miss, red) → DB → back to cache (hit, green) | MISS → HIT | tick, chime |

Rules for good suggestions:

- **One running diagram.** Long-form works best when one architecture grows
  on screen (users → server → LB → replicas → cache → CDN → shards → queue →
  gateway) and concept scenes cut away from it and come back. The viewer
  always knows where they are.
- **Pain, then fix.** Before each new component show the problem as a red
  chip ("💀 DB dies = everything lost"), then pop in the fix.
- **Motion explains, never decorates.** Animate the thing the voice is
  describing at that moment: a request dot travelling an arrow, a box
  turning red when it fails, a counter emptying, a ring rotating to the next
  node. Nothing loops in the background.
- **Concept cut-aways** (full frame, clean white board): table
  comparisons (SQL vs NoSQL), an index lookup, cache-aside, a hash ring,
  the CAP triangle, a token bucket, the "nines" table, timelines.
- **Navigation chrome:** top step bar (`STEPS`), full-screen chapter cards
  (`CHAPTERS`), a topic map on the right edge (`TOPICS`) that ticks as
  topics are covered, and a recap scene that redraws the whole architecture.
- **When to pick 3D instead:** a physical metaphor or a real-world story
  (a person, a phone, a data centre). Use 2D for architecture and interview
  answers; it is faster to build, easier to read at 16:9, and re-times
  cleanly.

## Building a 2D family

1. Add the visual id to the `visual` enum in `src/model.ts`, register the
   frame in `src/Reel.tsx` and the SFX in `src/motion/sfx.ts`.
2. **Model (`src/<topic>Model.ts`):** `BEATS` (ordered ids), `STEPS`,
   `CHAPTERS`, `TOPICS`, `SCENES` (`[beatId, sceneName]`, the scene starts at
   that beat). Cues come from the timeline, never hard-coded seconds:
   `c.lb1` is the beat start and `c["lb1.2"]` is the start of its third
   caption segment. `sceneAt(t)` picks the scene. Return `SfxCue[]` from the
   same cues.
3. **Frame (`src/<Topic>Frame.tsx`):** one SVG `viewBox="0 0 1920 1080"`
   per scene, built from the shared primitives exported by `NetflixFrame.tsx`:
   `Box`, `Cyl` (database), `Cloud`, `Queue`, `Chip`, `Panel`, `Code`
   (API line), `Txt`, and `Arrow` with a curve (`H`, `V`, `L`, `Q`) whose
   `p` progress draws it and `dots` sends request dots along it. Time helpers:
   `e(t, at, len)` (eased 0→1) and `pop(t, at)` (scale-in style). For 9:16
   2D Shorts use the primitives in `BlinkitHldFrame.tsx` (`Box`, `Chip`,
   `Edge`, `Token`).
4. Keep everything a pure function of `t` (no `Math.random()`, no timers),
   so any frame can be seeked and rendered identically.
5. **Tests (`tests/<topic>.test.ts`):** 16:9 size, language, strictly
   ordered cues, every `SCENES`/`CHAPTERS` id exists, end card hold, SFX in
   bounds. Run `npm run check`.
6. **Stills:** `npx tsx .github/skills/motion-reel/scripts/stills.ts <slug>
   <outdir> <frames...>` detects 16:9. Check one frame per scene, each
   chapter card, the recap and the end card; contact sheet with
   `scale=480:270,tile=4x3`.

## Layout and readability at 16:9

- Safe area: 72 px side margins; keep the bottom ~200 px for captions.
- Minimum text: 24 px labels, 30 px box titles, 44 px+ headlines.
- At most ~9 boxes on screen; dim (`dim`) what the voice is not talking about.
- One accent colour per idea (green = healthy/hit, red = failure/miss,
  orange = cache, blue = data stores, purple = services).
- Chapter cards hold ≥ 1.2 s; the end card holds ≥ 1.5 s with the channel
  avatar (`public/brand/avatar.png`, supplied locally by the creator).

## Long-form packaging

- YouTube title: hook-first, the term people search + a promise (≤ 70 chars).
- Description: 2–3 lines, then emoji bullets of what is covered, then
  chapters (`00:00 Intro` …) taken from the `CHAPTERS` cue times.
- Thumbnail: one bold 2–4 word headline + the most recognisable diagram.
