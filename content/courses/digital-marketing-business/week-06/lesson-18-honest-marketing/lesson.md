---
id: "dmk-w06-l18"
course: "digital-marketing-business"
week: 6
order: 18
title: "Honest marketing: checking AI content, no fake claims"
goal: "You will spot misleading marketing, check AI-written content for false claims, and market in a way that builds long-term trust."
duration_min: 15
status: "draft"
glossary:
  - en: "honest"
    sw: "mwaminifu"
  - en: "misleading"
    sw: "potofu"
  - en: "claim"
    sw: "dai"
  - en: "review"
    sw: "maoni ya mteja"
  - en: "reputation"
    sw: "sifa"
---

:::video
script: video-script.md
:::

:::text
Marketing works best when people **trust** you. One misleading post can destroy months of good work, and in a small community, news travels fast.

**Common dishonest marketing (avoid it):**
- **False claims**: "100% guaranteed to cure…", "the cheapest in Kenya", "trusted by thousands" (when it isn't true)
- **Fake reviews**: writing reviews yourself, or paying people to praise you
- **Fake photos**: using pictures that aren't your real products
- **Hidden costs**: advertising a low price, then adding charges
- **Fake urgency**: "Only 1 left!" every day

**Health claims** (on food, herbs, cosmetics) are especially serious. Claiming a product cures illness can mislead people about their health and may break the law. Never make medical claims you can't prove.
:::

:::illustration
src: images/honest-seller.webp
alt: "A smiling seller showing a customer the real product next to its photo on a phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A friendly young woman at a market stall holding up a real handmade basket beside her phone showing a photo of the same basket, a satisfied customer nodding, bright daylight."
:::

:::text
**How to check AI-written marketing:**
1. **Numbers**: are prices, quantities and dates correct?
2. **Claims**: can you prove every claim? If not, remove it.
3. **Words like "best", "guaranteed", "cure", "100%"**: be very careful.
4. **Your voice**: does it sound like you?

**Honest marketing that works:**
- **Real reviews**, shared with the customer's permission
- **Show your process**: how you make or source products
- **Clear prices**, no surprises
- **Admit mistakes** and fix them publicly and politely

**In Kenya**, consumer protection law requires businesses to describe goods and services honestly. When in doubt, choose the truth.
:::

:::warning
Never write fake reviews or pay for them. If customers discover it, they'll stop trusting everything you say.
:::

:::try
type: ai-chat-sim
mode: "check-answer"
instructions: "AI wrote this caption for a small herbal tea seller. Find the dishonest or risky parts."
start:
  assistant_name: "Jua Practice AI"
  ai_answer: "Our herbal tea CURES diabetes and high blood pressure in 7 days, 100% guaranteed! Trusted by 50,000 Kenyans. Only 1 packet left! Was 1,000, now 200 (plus delivery and packaging fees)."
  known_issues: ["Medical claims ('cures diabetes') are false and dangerous.", "'100% guaranteed' can't be proven.", "'Trusted by 50,000 Kenyans' is probably invented.", "'Only 1 packet left' is likely fake urgency.", "Extra fees are hidden behind a low price."]
tasks:
  - id: "health"
    text: "Find the most dangerous claim."
    check: "issue_found:medical_claim"
  - id: "more"
    text: "Find at least 2 other dishonest parts."
    check: "issue_found>=3"
  - id: "rewrite"
    text: "Write an honest caption for the same tea."
    check: "answer_given"
:::

:::quiz
- q: "Which claim should you never make without proof?"
  options: ["Our product cures diabetes", "Our tea is made from local leaves", "We open at 7 a.m."]
  answer: "Our product cures diabetes"
  why: "Medical claims can harm people's health."
- q: "What's wrong with writing your own reviews?"
  options: ["They're fake and destroy trust when discovered", "They take too long", "Nothing"]
  answer: "They're fake and destroy trust when discovered"
  why: "Only share real reviews, with permission."
- q: "AI adds 'the cheapest in Kenya' to your caption. What do you do?"
  options: ["Remove it unless you can prove it", "Keep it", "Add 'in Africa' too"]
  answer: "Remove it unless you can prove it"
  why: "If you can't prove it, don't publish it."
:::

:::tutor
Treat health and medical claims seriously. If a learner is selling herbal or cosmetic products, guide them to describe ingredients and taste honestly, not health effects.
Don't give legal advice; point learners to the official consumer protection authority in their country for details.
:::
