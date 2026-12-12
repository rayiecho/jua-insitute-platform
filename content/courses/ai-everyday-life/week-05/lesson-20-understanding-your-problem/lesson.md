---
id: "aie-w05-l20"
course: "ai-everyday-life"
week: 5
order: 20
title: "Using AI to understand a problem"
goal: "You will use AI to explore a problem in your community, ask better research questions, and check what AI says with real people and sources."
duration_min: 15
status: "draft"
glossary:
  - en: "problem"
    sw: "tatizo"
  - en: "cause"
    sw: "chanzo"
  - en: "research"
    sw: "utafiti"
  - en: "evidence"
    sw: "ushahidi"
  - en: "community"
    sw: "jamii"
---

:::video
script: video-script.md
:::

:::text
Every great project starts with a problem you truly understand. In Jua's mission phase (weeks 9–12), you'll work on a change you want to make. AI can help you think, but **you and your community know the real situation**.

**Use AI to:**
- **Break a problem into causes:** "Why might young people in a farming village struggle to find work?"
- **List questions to ask people:** "What 8 questions should I ask local farmers about selling their crops?"
- **Learn what others have tried:** "What are common ways communities reduce plastic waste? Keep it simple."

**Then check with reality:**
1. **Talk to people** affected by the problem. Ask your questions.
2. **Look for real numbers** from trusted sources (government, schools, local leaders).
3. **Compare.** Where AI's guesses don't match what people tell you, **trust the people**.

AI gives general ideas. Your village is specific. That's where you add value.
:::

:::illustration
src: images/problem-tree.webp
alt: "A tree drawing with roots labelled as causes and branches as effects of a community problem"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A simple drawing of a big tree on paper pinned to a hub wall, roots and branches marked with small symbols, a young woman pointing at the roots while friends look on."
:::

:::tip
Use a **problem tree**: write the problem on the trunk, the **causes** as roots, and the **effects** as branches. Ask AI to help you fill it in, then correct it with what people tell you.
:::

:::try
type: ai-chat-sim
mode: "chat"
instructions: "Pick a real problem in your community. Use the practice AI to understand it better."
start:
  assistant_name: "Jua Practice AI"
tasks:
  - id: "describe"
    text: "Describe your problem in 1–2 sentences and ask the AI for possible causes."
    check: "message_sent"
  - id: "questions"
    text: "Ask the AI for 5–8 questions you could ask people affected by the problem."
    check: "message_sent>=2"
  - id: "tree"
    text: "Write your own problem tree in the notes box: 1 problem, 3 causes, 2 effects."
    check: "notes_written"
  - id: "check"
    text: "Write one thing you'll check with a real person this week."
    check: "answer_given"
:::

:::quiz
- q: "AI says one cause of a problem in your village, but people there tell you something different. Who do you trust?"
  options: ["The people affected", "The AI, always", "Neither"]
  answer: "The people affected"
  why: "AI gives general ideas; local people know the real situation."
- q: "In a problem tree, what are the roots?"
  options: ["The causes", "The effects", "The solution"]
  answer: "The causes"
  why: "Roots are causes; branches are effects."
- q: "Which is the most useful way to use AI here?"
  options: ["To suggest questions you can ask real people", "To invent facts about your village", "To decide everything for you"]
  answer: "To suggest questions you can ask real people"
  why: "AI helps you prepare; people give you the answers."
:::

:::tutor
Help learners choose a problem that is specific and local (e.g. "young people in Ogwedhi can't get to computer classes" rather than "unemployment in Africa"). This becomes their mission-phase project.
Remind them never to share private details about other people with AI tools.
:::
