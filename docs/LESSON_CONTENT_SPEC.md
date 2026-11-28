# Jua Institute: Lesson Content Spec (IT Fundamentals first)

Put this file in the repo (for example `docs/LESSON_CONTENT_SPEC.md`) and point Claude Code at it.
It explains how lessons are written, stored, rendered and turned into videos, so content written
outside the repo (by Claude in chat, or by Regan) drops straight into the app.

---

## 0. Prompt to give Claude Code

> Read `docs/LESSON_CONTENT_SPEC.md`. First, audit how courses and lessons are currently stored
> (Supabase tables, any seed files) and how a lesson page renders. Do not replace the existing
> schema: extend it to support the lesson blocks in section 3. Then build, in this order:
> 1. The lesson block renderer components (section 4).
> 2. A loader that imports lesson files from `content/courses/it-fundamentals/` into the database (section 5).
> 3. The video generation script (section 6).
> 4. The illustration folder conventions (section 7).
> Show me the plan and the schema changes before writing code. Keep pages light for low-bandwidth hubs.

---

## 1. Who the learners are

- Rural youth and adults in Ogwedhi, Kisumu County. Many have never used a computer.
- They learn on shared hub computers in **15-minute sessions**.
- English is a second or third language. Use short sentences, simple words and local examples
  (M-Pesa, KSh, market, school, farm). Key words get a Swahili (and later Dholuo) translation.
- Internet at the hub is limited, so every page must load fast.

## 2. How work is split

| Who | Does what |
|---|---|
| Claude (chat) | Writes the course outline and lesson files in the format below, plus video scripts and image prompts |
| Claude Code (repo) | Schema, block components, content loader, video pipeline, asset storage |
| Regan | Reviews every lesson before it goes live, tests at the hub, records feedback |

Rule: **a lesson is not live until Regan has reviewed it.** Each lesson file has `status: draft | reviewed | live`.

## 3. Lesson file format

One Markdown file per lesson, with YAML frontmatter, at
`content/courses/it-fundamentals/week-01/lesson-01-meet-the-computer.md`.

```markdown
---
id: itf-w01-l01
course: it-fundamentals
week: 1
order: 1
title: Meet the computer
goal: You will name the main parts of a computer and turn it on and off safely.
duration_min: 15
status: draft
glossary:
  - en: monitor
    sw: skrini
  - en: keyboard
    sw: kibodi
---

:::video
script: video-script.md
:::

:::text
A computer has four main parts you can touch...
:::

:::illustration
src: parts-of-a-computer.png
alt: A desktop computer with the monitor, keyboard, mouse and system unit labelled
prompt: (see section 7)
:::

:::tip
Always shut down from the Start menu. Pressing the power button can lose your work.
:::

:::try
type: label-the-parts
instructions: Drag each word to the right part of the computer.
:::

:::quiz
- q: Which part shows you pictures and words?
  options: [Keyboard, Monitor, Mouse]
  answer: Monitor
  why: The monitor is the screen.
:::

:::tutor
Common mistakes: confusing the monitor with the computer itself.
Hint if stuck: "Point to the part you look at."
:::
```

### Block types

| Block | Purpose | Notes |
|---|---|---|
| `video` | Short lesson video, 2 to 4 min | Generated from a script (section 6); always has captions |
| `text` | Explanation | Max about 150 words per block |
| `illustration` | Image or diagram | Screenshot, SVG diagram or generated image (section 7) |
| `tip` | Quick tip callout | One or two sentences, gold accent |
| `warning` | Safety note | Scams, passwords, unplugging safely |
| `try` | Interactive practice | Uses a named simulator (section 4) |
| `code` | Code sandbox | Only in later weeks (HTML, command line) |
| `quiz` | 3 questions to check understanding | Instant feedback with `why` |
| `tutor` | Notes for the AI tutor, not shown to learners | Mistakes, hints, how to explain simply |

### 15-minute lesson shape

1. Goal (one sentence)
2. Video (2 to 4 min) or text and illustration
3. Tip
4. Try it (about 7 min)
5. Quiz (3 questions)

## 4. Components to build

- `LessonPage` that renders blocks in order, with a progress bar and a "Next" button.
- `VideoBlock`: lazy-loaded, 720p, captions (VTT), a "read instead" text fallback.
- `TipBlock`, `WarningBlock`: callouts in brand colours (gold `#E8A93C`, amber `#C97A2B`, charcoal `#17140F`).
- `QuizBlock`: one question at a time, saves score to learner progress.
- `TryBlock` simulators, for IT Fundamentals weeks 1 to 4:
  - `mouse-practice`: click, double-click, right-click and drag targets, timed.
  - `typing-trainer`: home-row drills, words and short sentences, words-per-minute score.
  - `label-the-parts`: drag labels onto an image.
  - `file-explorer-sim`: create, rename, move and delete folders and files in a fake desktop.
  - `browser-sim`: a fake browser with an address bar and search results.
  - `spot-the-scam`: decide whether a message is safe or a scam.
  - `email-sim`: write and send an email in a fake inbox.
- `CodeBlock`: reuse the existing sandbox. Needed only from later weeks.
- Glossary hover: tapping a word shows its Swahili translation.

## 5. Content loader

- Script: `scripts/load-content.ts` reads `content/courses/**/*.md`, validates frontmatter and blocks,
  and upserts course, week and lesson rows by `id`.
- Loads only `status: reviewed` or `live`, unless run with `--include-drafts` for preview.
- Fails loudly on a missing image, video script or invalid quiz answer.

## 6. Video pipeline (cheap, repeatable)

No avatars at first. Each video is branded slides plus a narrated voice, built automatically.

1. Each lesson folder has `video-script.md`: a list of scenes, each with on-screen text, an image and narration.
2. Render each scene as a branded HTML slide and screenshot it with Playwright at 1280x720.
3. Generate narration per scene with the TTS provider already in the stack (Cartesia). Use a warm, slow, clear voice.
4. Join images and audio with ffmpeg into MP4: H.264, 720p, `-preset veryfast`, CRF about 28. Target under 15 MB.
5. Build captions (VTT) from the narration text.
6. Upload to storage and save the URL on the lesson.

Script: `scripts/make-video.ts <lesson-id>`. It must be re-runnable when a script changes.
For "how to" lessons, add screen recordings of real tasks later, made by Regan at the hub.

Possible link: AfriVid Studio could later produce these videos.

## 7. Illustrations

Store in `content/courses/it-fundamentals/<week>/<lesson>/images/`.

Pick the cheapest honest option:

1. **Real screenshots** for anything on screen (desktop, browser, email). Best for learning.
2. **SVG diagrams** made in code for concepts (parts of a computer, how the internet works).
3. **Generated images** for scenes and stories, with one fixed style so all lessons match:

> Warm flat illustration, rural Kenyan setting, young African learners at a simple
> computer hub, soft gold and charcoal palette, clean lines, no text, no brand logos.

Rules:
- No real brand logos or copied images. Only use outside material licensed for commercial use (for example CC BY).
- Compress images to WebP, under 150 KB each.
- Every image has `alt` text.

## 8. IT Fundamentals: weeks 1 to 4 (first 12 lessons)

| Week | Lesson | Title | Try it |
|---|---|---|---|
| 1 Meet the computer | 1 | Parts of a computer, and turning it on and off safely | label-the-parts |
| | 2 | Using the mouse | mouse-practice |
| | 3 | Using the keyboard | typing-trainer |
| 2 Using the computer | 4 | The desktop, windows and apps | file-explorer-sim |
| | 5 | Files and folders | file-explorer-sim |
| | 6 | Typing practice and saving your work | typing-trainer |
| 3 The internet | 7 | What is the internet? | browser-sim |
| | 8 | Using a browser and searching | browser-sim |
| | 9 | Staying safe online: scams and passwords | spot-the-scam |
| 4 Communicating | 10 | Creating an email account | email-sim |
| | 11 | Writing and sending an email | email-sim |
| | 12 | Week 4 project and check-up test | quiz |

A short **starting test** (before lesson 1) and the **week 4 test** measure progress. Store both scores.
Later weeks (5 to 15) build towards IT support, networking basics, the command line and a final project.

## 9. Quality checklist per lesson

- [ ] Goal is one clear sentence
- [ ] Fits in 15 minutes
- [ ] Uses local examples and simple English
- [ ] Has at least one illustration and one tip
- [ ] Try-it works on a hub computer
- [ ] Quiz answers are correct, each with a `why`
- [ ] Video under 4 minutes, with captions
- [ ] Reviewed by Regan, then `status: reviewed`
