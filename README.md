# Motion Studio

An open-source, topic-to-reel studio for cinematic engineering explainers.

Give it a topic, such as **"Rate Limiting"**, and get a vertical reel for
YouTube Shorts and Instagram Reels, or a 16:9 long-form YouTube video:

- original Three.js 3D scenes, camera moves and kinetic typography;
- 2D animated whiteboard diagrams (an architecture that grows on screen,
  request dots on arrows, chapter cards, a recap), suggested beat by beat;
- long-form 1920×1080 videos of 4–10 minutes with English or Hinglish
  narration;
- sourced facts shown as short, credited cutouts of public sources;
- natural Hinglish narration (Sarvam Shubh) with full Roman-Hinglish captions,
  aligned to the recording on your machine;
- original music and SFX, synthesized in code and timed to the visuals;
- a 1080×1920 (or 1920×1080), 30 fps, H.264/AAC master, with an SRT file and
  publishing copy.

The topic → script → animation work is done by an AI coding agent (GitHub
Copilot) using the bundled skill
[`.github/skills/motion-reel/SKILL.md`](.github/skills/motion-reel/SKILL.md).
This repo supplies the engine, the guardrails and two reference reels:

| Example | Length | Shows |
|---|---|---|
| `tap-pay-motion-pilot` | 15 s | how contactless payment works, one cinematic hook |
| `sql-vs-nosql` | ≈ 60 s | a full explainer: one example, four demos, a decision rule |
| `hld-intro` | long-form, 16:9 | 2D whiteboard: one photo app grows from one server to a full architecture |
| `netflix-design`, `uber-design` | long-form, 16:9 | 2D "Design X" interview answers with chapters and a recap |
| `rate-limiter`, `load-balancer` | Short, 9:16 | 2D diagram Shorts built around an interview checklist |
| `crowdstrike-canary`, `outlook-outage-story` | Short, 9:16 | real-incident stories with credited source cutouts |

Narration, captions and source screenshots are generated locally and are not
in the repository, so these reels open as silent storyboards until you voice
them.

## Setup

Clone the repository:

```sh
git clone https://github.com/Yadavbalbir/motion-studio.git
cd motion-studio
```

Requirements: Node 22+, ffmpeg/ffprobe, Python 3.11, and a
[Sarvam](https://www.sarvam.ai/) API key on free/trial credits.

```sh
npm install
npx playwright install chromium
python3.11 -m venv .venv
.venv/bin/pip install -r voice/requirements.txt   # local caption alignment only
export SARVAM_API_KEY=...                          # environment only, never commit it
npm run check
```

On first use, caption alignment downloads Whisper base (about 139 MiB) into the
git-ignored `.models/whisper/` folder. Narration audio stays on your machine
during alignment.

## Making a reel

Ask the agent, for example: *"Create a reel: Rate Limiting"*. The skill then:

1. researches the topic and writes an 8-beat Hinglish script (Devanagari
   speech, Roman captions, sources), then **stops once for your approval**;
   for long-form, an English script of up to 60 beats;
2. **suggests the visuals** beat by beat (2D scene, what animates, label,
   SFX, any source cutout) and builds after you agree;
3. generates narration with `npm run voice -- <slug> --trial-credits-confirmed`;
4. builds the visual family for the topic (3D or 2D), iterating with stills;
5. renders a narrated preview and suggests a title, a short description and
   hashtags.

Ask for *"a long-form video: Design Netflix"* to get a 16:9 2D video
([long-form-2d.md](.github/skills/motion-reel/long-form-2d.md)). For a real
incident or news story, the agent sources every fact and shows short,
credited cutouts of the sources
([public-sources.md](.github/skills/motion-reel/public-sources.md)).

Before the final export, listen to the preview and set the three `review` flags.

```sh
npm run dev                                   # studio: http://127.0.0.1:5173/?reel=<slug>
npm run reel -- new <slug>                    # copy the example storyboard (replace all content)
npm run reel -- validate <slug>
npm run voice -- <slug> --trial-credits-confirmed
npm run reel -- prepare <slug>                # re-time from existing audio, no credits
npm run render -- <slug> --silent-preview --draft
npm run render -- <slug> --preview
npm run render -- <slug>                      # final; requires narration and approved reviews
npx tsx .github/skills/motion-reel/scripts/stills.ts <slug> <outdir> <frames...>
npm run proof -- <slug> <name> <url> --text "phrase"   # credited source cutout → public/proof/<slug>/
node tools/voice-studio/server.mjs <slug> <takes-folder> 4321   # record your own narration takes per beat
```

Local-only folders (git-ignored): `public/generated/` (narration, captions),
`public/proof/` (third-party screenshots, used as credited excerpts) and
`public/brand/` (your avatar for end cards: `public/brand/avatar.png`).

Without a prepared voice, the studio shows a silent storyboard marked as a
preview. The studio player plays the narration only; the exported MP4 has the
full mix.

## Content contract

`src/model.ts` defines the reel JSON in `public/reels/<slug>.json`:

- `format`: `short` (15–90 s) or `explainer` (90–120 s), both 1080×1920 with
  at most 18 beats; or `long` (240–600 s), 1920×1080 with at most 60 beats.
  These limits apply to the exported duration, which comes from the audio as
  measured.
- `voice.language`: `hi-IN` (default, Hinglish) or `en-IN` (English, used by
  long-form). Alignment follows the language.
- Each beat has a `speech` field (Devanagari with English technical terms, or
  plain English for `en-IN`) and a Roman `caption`. `captionSegments` must join up to both texts
  exactly, so captions can never become summaries.
- Every beat uses the same `visual` family (for example `sql-motion`).
- `review.technical`, `review.pronunciation` and `review.visuals` start as
  `false`. Reset them after any content or voice change.

## Voice policy

- Voice: Sarvam `bulbul:v4-flash`, speaker `shubh_enhi_companion`, requested
  at pace 1.
- Speed (for example 1.5×) is applied locally with ffmpeg `atempo`, which keeps
  the pitch. Never apply speed twice.
- Each run makes a bounded number of requests: 8 for `short`, 18 for
  `explainer`, 60 for `long`. There are no retries and no paid fallback. Audio is cached by its
  text and voice, so visual edits never cost credits.
- Use free or trial credits only. Keep keys out of files and logs.

## Adding a visual family

1. Add `<topic>-motion` to the `visual` enum in `src/model.ts`.
2. Create these files:
   - `src/<topic>MotionModel.ts`: cues found from caption text, plus SFX cues;
   - `src/<Topic>MotionScene.ts`: the Three.js set, objects and camera;
   - `src/<Topic>MotionFrame.tsx` and `src/<topic>Motion.css`: kinetic text, captions and the end card.
3. Register the frame in `src/Reel.tsx` and the SFX in `src/motion/sfx.ts`.
4. Add `tests/<topic>-motion.test.ts`, then run `npm run check`.

Shared building blocks live in `src/motion/`. Copy the `sql-vs-nosql` files as
a structural template for 3D, `hld-intro` (16:9) or `rate-limiter` (9:16) for
2D. The full set of craft rules is in the skill.

## Delivery package

`output/<slug>/` contains:

- the MP4;
- a cover still;
- SRT captions;
- the transcript;
- platform copy;
- references;
- the timeline;
- a media verification report.

Preview files have a `preview` prefix. Only a reviewed final render writes
`reel.mp4`.

| Property | Final master |
|---|---|
| Frame | 1080×1920, vertical 9:16 (`long`: 1920×1080, 16:9) |
| Motion | 30 fps, deterministic frame-based animation |
| Video | H.264, yuv420p, MP4 with fast start |
| Audio | AAC, 48 kHz, two-pass loudness normalization to −16 LUFS / −1.5 dBTP |
| Captions | Full spoken Roman Hinglish, locally aligned and burned in, plus SRT |

## Contributing

Contributions are welcome: bug fixes, new visual families, documentation,
accessibility improvements and focused tests. See [CONTRIBUTING.md](CONTRIBUTING.md)
for setup, pull request guidance and the reel production requirements.
You can run the studio and automated checks without a Sarvam key; a key is
needed only to generate narration.

Use [GitHub issues](https://github.com/Yadavbalbir/motion-studio/issues) for
bugs and feature proposals. Report vulnerabilities privately as described in
[SECURITY.md](SECURITY.md).

## License

Motion Studio is licensed under the [MIT License](LICENSE).
Third-party dependencies, fonts and services retain their own licenses and
terms; the MIT license does not grant service access or voice credits.
