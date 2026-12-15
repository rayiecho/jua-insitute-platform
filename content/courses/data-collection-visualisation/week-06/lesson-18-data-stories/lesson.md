---
id: "da2-w06-l18"
course: "data-collection-visualisation"
week: 6
order: 18
title: "Telling a story with data"
goal: "You will turn findings into a short data story that leads to a decision."
duration_min: 15
status: "draft"
glossary:
  - en: "story"
    sw: "hadithi"
  - en: "context"
    sw: "muktadha"
  - en: "finding"
    sw: "matokeo"
  - en: "action"
    sw: "hatua"
  - en: "audience"
    sw: "hadhira"
---

:::video
script: video-script.md
:::

:::text
Numbers alone rarely change minds. A **data story** connects numbers to **people** and **action**.

**A simple data story structure:**
1. **Context**: why this matters. "Young people in Muhoroni sub-county need digital skills for work, but the nearest training is in town."
2. **Finding**: the key number. "55% of the 40 young people we surveyed would join a digital skills course."
3. **Detail**: what's behind it. "Interest was highest in Nyang'oma (11 of 14), and among smartphone owners."
4. **Human voice**: one quote (with permission). "'If it was near home, I would come every day.' (Female, 21, Nyang'oma)"
5. **Action**: what should happen. "Start the first course in Nyang'oma, and plan offline options for those without smartphones."
:::

:::illustration
src: images/data-story.webp
alt: "A young woman presenting a chart and a quote to community leaders under a tree"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A community meeting under a large tree, a young woman standing beside a flip chart with a simple bar chart and a speech-bubble shape (no readable text), village elders and youth seated listening attentively, late afternoon light."
:::

:::text
**Know your audience:**
- **Community members**: simple words, one chart, local examples, maybe in Kiswahili or Dholuo.
- **NGO or county officers**: key numbers, method (sample size), limits, recommendations.
- **Funders**: the problem, the evidence, the impact your action will have.

**Be honest about limits:** "This was a small survey of 40 young people in 4 villages; results may not represent the whole sub-county."
:::

:::tip
One strong chart plus one real quote is often more convincing than ten charts.
:::

:::try
type: ai-chat-sim
mode: "draft-edit"
instructions: "Write a 5-part data story (120–250 words) from the youth survey for a county youth officer. Use real numbers from the dataset. Ask the AI for feedback only."
start:
  assistant_name: "Jua Practice AI"
  min_words: 120
  max_words: 250
  ai_role: "feedback_only"
tasks:
  - id: "draft"
    text: "Write your data story: context, finding, detail, voice, action."
    check: "draft_written"
  - id: "feedback"
    text: "Ask: \"Is my action clearly supported by the numbers, and did I state the limits?\""
    check: "feedback_requested"
  - id: "revise"
    text: "Improve it yourself."
    check: "draft_revised"
:::

:::quiz
- q: "What does a data story add to numbers?"
  options: ["People, meaning and a clear action", "More decimal places", "Extra charts"]
  answer: "People, meaning and a clear action"
  why: "Stories lead to decisions."
- q: "Which part says what should happen next?"
  options: ["Action", "Context", "Detail"]
  answer: "Action"
  why: "End with a clear recommendation."
- q: "Why state the limits of your survey?"
  options: ["So decisions aren't based on over-confident claims", "To make it longer", "To confuse readers"]
  answer: "So decisions aren't based on over-confident claims"
  why: "Honesty builds trust."
:::

:::tutor
The quote in the example is invented for teaching; learners must only use real quotes, with permission, in their own work. In feedback_only mode, never rewrite the story.
:::
