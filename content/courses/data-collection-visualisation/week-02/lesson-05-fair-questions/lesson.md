---
id: "da2-w02-l05"
course: "data-collection-visualisation"
week: 2
order: 5
title: "Writing clear, fair questions"
goal: "You will write questions that are clear, neutral and easy to answer honestly."
duration_min: 15
status: "draft"
glossary:
  - en: "bias"
    sw: "upendeleo"
  - en: "neutral"
    sw: "kutokuegemea"
  - en: "leading question"
    sw: "swali elekezi"
  - en: "clear"
    sw: "wazi"
  - en: "translate"
    sw: "kutafsiri"
---

:::video
script: video-script.md
:::

:::text
Badly written questions give **wrong data**, even if everything else is perfect.

**Five common mistakes:**

| Mistake | Bad | Better |
|---|---|---|
| **Leading** | "Don't you agree Jua's courses are excellent?" | "How would you rate the course? 1–5" |
| **Two questions in one** | "Is the course useful and affordable?" | Ask usefulness and affordability separately |
| **Jargon** | "Do you have digital literacy?" | "Can you send an email on your own?" |
| **Vague time** | "Do you use the internet often?" | "How many days last week did you use the internet?" |
| **Assumptions** | "Which laptop do you use?" | "Do you use a laptop? If yes, which?" |
:::

:::illustration
src: images/fair-questions.webp
alt: "A young woman testing a survey question with a friend, who looks confused at one question"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. Two young people sitting on a bench outside a village shop, one holding a phone survey and watching, the other reading it with a slightly puzzled expression, a gentle, humorous moment, daylight."
:::

:::text
**Language matters:**
- Use **simple words** your respondents use every day.
- If people speak Kiswahili, Dholuo or Kinyarwanda more comfortably, **translate** carefully, and check the translation with a native speaker so the meaning stays the same.
- Keep questions **short**: one idea each.

**Sensitive questions** (income, health, family) go **later** in the survey, after trust is built, and should allow "Prefer not to say".

**Order:** start with easy, friendly questions, keep related questions together, and end with "Is there anything else you'd like to tell us?"
:::

:::tip
Read each question aloud to a friend. If they ask "What do you mean?", rewrite it.
:::

:::try
type: ai-chat-sim
mode: "draft-edit"
instructions: "Rewrite these 4 bad questions: 1) 'Don't you think online learning is better?' 2) 'Is your phone fast and cheap?' 3) 'Do you have good ICT competencies?' 4) 'How much money does your family earn?' (asked first). Ask the AI for feedback only."
start:
  assistant_name: "Jua Practice AI"
  min_words: 30
  max_words: 120
  ai_role: "feedback_only"
tasks:
  - id: "draft"
    text: "Rewrite all 4 questions."
    check: "draft_written"
  - id: "feedback"
    text: "Ask: \"Are my questions neutral, clear and one idea each?\""
    check: "feedback_requested"
  - id: "revise"
    text: "Improve them yourself."
    check: "draft_revised"
:::

:::quiz
- q: "Which is a leading question?"
  options: ["Don't you agree the course is excellent?", "How would you rate the course from 1 to 5?", "How many lessons did you finish?"]
  answer: "Don't you agree the course is excellent?"
  why: "It pushes people towards an answer."
- q: "Where should sensitive questions go?"
  options: ["Later, after trust is built, with 'Prefer not to say'", "First", "Nowhere, ever"]
  answer: "Later, after trust is built, with 'Prefer not to say'"
  why: "Build trust first."
- q: "What's wrong with 'Is the course useful and affordable?'"
  options: ["It asks two questions in one", "It's too short", "Nothing"]
  answer: "It asks two questions in one"
  why: "Split it."
:::

:::tutor
In feedback_only mode, never rewrite the learner's questions. Point out leading words, double questions, jargon and order issues.
:::
