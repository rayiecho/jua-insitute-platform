---
id: "aie-w05-l22"
course: "ai-everyday-life"
week: 5
order: 22
title: "Writing about your mission, in your own voice"
goal: "You will write a short description of your mission yourself, then use AI only for feedback, keeping your own words and story."
duration_min: 15
status: "draft"
glossary:
  - en: "mission"
    sw: "dhamira"
  - en: "story"
    sw: "hadithi"
  - en: "feedback"
    sw: "maoni"
  - en: "honest"
    sw: "mkweli"
  - en: "voice"
    sw: "sauti yako"
---

:::video
script: video-script.md
:::

:::text
Soon you'll describe your mission to mentors, funders, or scholarship and university committees. They want to hear **you**: your story, your village, your reasons.

**Write it yourself first.** A strong short mission description answers:
1. **The problem:** what you've seen, and who it affects
2. **Why you:** your connection to it
3. **Your idea:** what you'll do about it
4. **Proof:** something you've already done, even small
5. **What's next:** your next step

**Then use AI as an editor, not an author:**
- ✅ "Point out unclear sentences in my paragraph. Don't rewrite it."
- ✅ "Which part of my story is weakest?"
- ✅ "Check my spelling and grammar, and list the changes."
- ❌ "Write my scholarship essay for me."

**Why it matters:** many applications (including Jua's) **do not allow AI-written essays**, and reviewers may ask you to talk about what you wrote. If the words aren't yours, it shows, and you can lose the opportunity. Your real story, in your own words, is your strongest asset.
:::

:::illustration
src: images/own-voice.webp
alt: "A learner writing by hand, with an AI chat on the side giving small feedback notes"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman writing in a notebook at a hub desk, a phone beside her showing a chat with short feedback notes, gold light falling on her handwritten page."
:::

:::tip
Read your paragraph out loud. If it doesn't sound like you speaking, change it until it does.
:::

:::try
type: ai-chat-sim
mode: "draft-edit"
instructions: "Write your mission paragraph yourself (80–150 words). Then ask the practice AI for feedback only, and improve it in your own words."
start:
  assistant_name: "Jua Practice AI"
  min_words: 80
  max_words: 150
  ai_role: "feedback_only"
tasks:
  - id: "draft"
    text: "Write your mission: problem, why you, your idea, proof, next step."
    check: "draft_written"
  - id: "feedback"
    text: "Ask the AI for feedback without rewriting (for example, \"Which sentence is unclear?\")."
    check: "feedback_requested"
  - id: "revise"
    text: "Improve your paragraph yourself, using the feedback."
    check: "draft_revised"
  - id: "aloud"
    text: "Read it out loud. Does it sound like you? Answer Yes or No."
    check: "answer_given"
:::

:::quiz
- q: "What's the best way to use AI for an application essay?"
  options: ["Write it yourself, then ask AI for feedback", "Ask AI to write the whole essay", "Copy a friend's essay"]
  answer: "Write it yourself, then ask AI for feedback"
  why: "AI as editor, not author."
- q: "Why do reviewers ask applicants to discuss their essay?"
  options: ["To check the words and ideas are really theirs", "To waste time", "To test their phone"]
  answer: "To check the words and ideas are really theirs"
  why: "If the words aren't yours, it shows."
- q: "Which is the strongest part of a mission statement?"
  options: ["Your real story and proof of what you've done", "Long difficult words", "Copied quotes"]
  answer: "Your real story and proof of what you've done"
  why: "Reviewers remember real stories."
:::

:::tutor
In feedback_only mode, the practice AI must never rewrite the learner's paragraph; it points out unclear parts, asks questions, and lists spelling or grammar fixes for the learner to apply.
This paragraph becomes the starting point for the learner's mission-phase work and future applications. Be encouraging about non-native English: clarity matters more than fancy words.
:::
