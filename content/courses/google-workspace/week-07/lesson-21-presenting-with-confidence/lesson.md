---
id: "gws-w07-l21"
course: "google-workspace"
week: 7
order: 21
title: "Presenting with confidence"
goal: "You will write speaker notes, open presenter view, and practise speaking with confidence."
duration_min: 15
status: "draft"
glossary:
  - en: "speaker notes"
    sw: "maelezo ya mzungumzaji"
  - en: "presenter view"
    sw: "mwonekano wa mwasilishaji"
  - en: "audience"
    sw: "hadhira"
  - en: "confidence"
    sw: "kujiamini"
---

:::video
script: video-script.md
:::

:::text
**Speaker notes** are your private reminders. They sit **under** each slide, where it says **Click to add speaker notes**. The audience doesn't see them.

**To present:** click the arrow next to **Slideshow** → **Presenter view**. The slides fill the big screen, and a small window shows **your notes**, a **timer** and the next slide.

Move with the **arrow keys** or a click. Press **Esc** to stop.
:::

:::illustration
src: images/presenting.webp
alt: "A young woman presenting slides to her youth group with confidence"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A confident young woman presenting slides projected on a white wall in a village hall, her youth group listening attentively, one person clapping."
:::

:::text
**Five tips for speaking with confidence:**

1. **Practise** out loud two or three times.
2. **Look at people**, not at the screen.
3. **Speak slowly** and clearly.
4. Start with a **story** or a question.
5. End with **one clear ask**, for example "Join our clean-up day on Saturday!"
:::

:::tip
Feeling nervous is normal. Take one slow breath before you start.
:::

:::try
type: slides-sim
mode: "present"
instructions: "Get ready to present Our Youth Group (example)."
start:
  presentation: "Our Youth Group"
  slides: ["Our Youth Group", "Who we are", "What we do", "Our plan for 2027"]
tasks:
  - id: "notes"
    text: "Write speaker notes on at least 3 slides, one or two sentences each."
    check: "speaker_notes_count>=3"
  - id: "ask"
    text: "On the last slide's notes, write one clear ask, for example Join our clean-up day on Saturday."
    check: "speaker_notes_contains:4=Join"
  - id: "present"
    text: "Open Presenter view."
    check: "presenter_view_opened"
  - id: "navigate"
    text: "Move through all slides with the arrow key, then press Esc."
    check: "slideshow_completed"
:::

:::quiz
- q: "Who can see the speaker notes?"
  options: ["Only the presenter", "Everyone in the audience", "Nobody, not even you"]
  answer: "Only the presenter"
  why: "Notes are your private reminders."
- q: "Where do you open Presenter view?"
  options: ["The arrow next to Slideshow", "Insert, Image", "File, Download"]
  answer: "The arrow next to Slideshow"
  why: "Presenter view shows your notes and a timer."
- q: "What is a good way to end a presentation?"
  options: ["One clear ask, like Join our clean-up day", "Say nothing and sit down", "Read every slide again"]
  answer: "One clear ask, like Join our clean-up day"
  why: "A clear ask tells people what to do next."
- q: "What are speaker notes for?"
  options: ["Reminders for you while you present", "Text the audience reads", "Passwords"]
  answer: "Reminders for you while you present"
  why: "Only you see them in Presenter view."
- q: "How do you start showing slides full screen?"
  options: ["Click Slideshow (Present)", "Close the browser", "Print the slides"]
  answer: "Click Slideshow (Present)"
  why: "Press Esc to stop."
- q: "Which is a good habit when presenting?"
  options: ["Look at the audience and speak slowly", "Read every word from the slide", "Turn your back"]
  answer: "Look at the audience and speak slowly"
  why: "Practise before you present."
:::

:::tutor
If there is no projector, learners can practise presenting to a partner on the hub screen.
Encourage, don't criticise: name one thing they did well and one thing to try next time.
:::
