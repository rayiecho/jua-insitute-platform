---
id: "dmk-w06-l16"
course: "digital-marketing-business"
week: 6
order: 16
title: "Using AI to get ideas and draft captions"
goal: "You will use an AI assistant to brainstorm content ideas and improve captions, while keeping your own voice and facts."
duration_min: 15
status: "draft"
glossary:
  - en: "prompt"
    sw: "maagizo"
  - en: "brainstorm"
    sw: "kuchangia mawazo"
  - en: "draft"
    sw: "rasimu"
  - en: "voice"
    sw: "sauti / mtindo"
  - en: "fact"
    sw: "ukweli"
---

:::video
script: video-script.md
:::

:::text
AI assistants (like the Jua tutor, ChatGPT, Claude or Gemini) can save you time. Think of AI as a **helper with ideas**, not as the owner of your business.

**Good uses of AI in marketing:**
- **Brainstorming**: "Give me 15 post ideas for a small juice business in Kisumu."
- **Hooks**: "Write 10 different first lines for a post about same-day phone repair."
- **Improving your draft**: "Make this caption shorter and clearer. Keep my words where possible."
- **Planning**: "Turn these ideas into a 7-day plan using Tell, Trust, Trade."
- **Translating**: from English to simple Kiswahili, then you check it.

**A good prompt includes:** who your customer is, what you sell, where, the platform, the tone, and the length.

> "I sell fresh mandazi and tea at Nyang'oma market to students and boda riders, 6–9 a.m. Write 5 short WhatsApp status captions (max 25 words each), friendly tone, with one call to action each."
:::

:::illustration
src: images/ai-ideas.webp
alt: "A young woman using an AI assistant on her phone, with idea bubbles floating above"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman sitting on steps outside a small shop, looking at her phone with a thoughtful smile, simple glowing idea bubbles with small pictures (a cup, a camera, a calendar) floating above, warm light."
:::

:::text
**What AI can't do for you:**
- It **doesn't know your real prices, stock or location** unless you tell it.
- It can **make up facts** ("we've served 10,000 customers") that aren't true.
- It can sound **generic or foreign**. Your customers want to hear **you**.

**The rule: AI drafts, you decide.** Always:
1. Check every fact (prices, claims, dates).
2. Change words so it sounds like you and your customers.
3. Remove anything you can't prove.
:::

:::tip
Ask AI for 10 options, then pick the best 1–2 and rewrite them in your own words. Many options lead to better choices.
:::

:::try
type: ai-chat-sim
mode: "chat"
instructions: "Use the practice AI to brainstorm content for a real business. Write a full prompt with customer, product, place, platform, tone and length."
start:
  assistant_name: "Jua Practice AI"
tasks:
  - id: "prompt"
    text: "Write a full prompt asking for 10 post ideas."
    check: "message_sent"
  - id: "hooks"
    text: "Ask for 5 hooks for your best idea."
    check: "message_sent>=2"
  - id: "own"
    text: "In the notes box, rewrite your favourite hook in your own words."
    check: "notes_written"
:::

:::quiz
- q: "What's the best way to think about AI in marketing?"
  options: ["A helper with ideas; you make the decisions", "The owner of your business", "Always correct"]
  answer: "A helper with ideas; you make the decisions"
  why: "AI drafts, you decide."
- q: "AI writes 'Trusted by 10,000 customers' but you've had 200. What do you do?"
  options: ["Remove it or change it to the truth", "Keep it, it sounds good", "Make it 20,000"]
  answer: "Remove it or change it to the truth"
  why: "Never publish claims you can't prove."
- q: "Which prompt is better?"
  options: ["Mandazi seller at Nyang'oma, students and riders, 5 WhatsApp captions, max 25 words, friendly", "Write ads"]
  answer: "Mandazi seller at Nyang'oma, students and riders, 5 WhatsApp captions, max 25 words, friendly"
  why: "Details make AI more useful."
:::

:::tutor
Model good prompting. If the learner's prompt is vague, ask them follow-up questions rather than guessing.
Reinforce that published content is the learner's responsibility, even if AI helped.
:::
