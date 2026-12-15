---
id: "da2-w02-l06"
course: "data-collection-visualisation"
week: 2
order: 6
title: "Sampling: who and how many to ask"
goal: "You will choose who to survey and how many, and understand how sampling affects what you can conclude."
duration_min: 15
status: "draft"
glossary:
  - en: "population"
    sw: "idadi ya watu wote wanaohusika"
  - en: "sample"
    sw: "sampuli"
  - en: "random"
    sw: "bila mpangilio"
  - en: "representative"
    sw: "inayowakilisha"
  - en: "bias"
    sw: "upendeleo"
---

:::video
script: video-script.md
:::

:::text
You usually can't ask everyone. You ask a **sample**, a smaller group, and use it to learn about the **population**, everyone you care about.

> Population: all young people aged 16–30 in Muhoroni sub-county
> Sample: 40 young people you interview

**A good sample is representative**: it looks like the population. If half the young people are women, roughly half your sample should be too.

**Ways to sample:**
- **Random**: everyone has an equal chance (e.g. pick every 5th house). Best for fair results.
- **Stratified**: make sure each group is included (e.g. 10 people from each of 4 villages).
- **Convenience**: whoever is easy to reach (friends, people at the market). Quick, but **biased**.
:::

:::illustration
src: images/sampling.webp
alt: "A bowl of mixed beans with a small spoonful taken out, representing a sample"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A simple illustration of a large bowl of mixed coloured beans (representing a population) and a small spoon holding a few beans of each colour, with a young person tasting soup from a pot in the background as a metaphor, warm colours."
:::

:::text
**Think of tasting soup:** you don't need to drink the whole pot, but you must **stir it first** (mix well) so your spoonful tastes like the pot.

**Sampling bias examples:**
- Interviewing only at the market at 10 a.m. misses people at work or school.
- Interviewing only by WhatsApp misses people without smartphones (who may be the ones you most need to hear from!).

**How many?** More people usually means more reliable results, but costs more time. For a small community survey, **30–100** is a common starting range. Large official surveys use statistics to calculate sample size. **Always report your sample size and how you chose people**, so readers know how far to trust the results.
:::

:::tip
Write one line in every report: 'We surveyed 40 young people from 4 villages, chosen by…'. It's a mark of a professional.
:::

:::try
type: ai-chat-sim
mode: "check-answer"
instructions: "Read this sampling plan for a survey about youth and digital skills. What's wrong?"
start:
  assistant_name: "Jua Practice AI"
  ai_answer: "We'll survey 40 youth by posting a Google Form in our ALU WhatsApp group, then say the results show what all rural youth in Kisumu County think."
  known_issues: ["An ALU WhatsApp group isn't representative of rural youth in Kisumu County.", "An online form misses young people without smartphones or data.", "The conclusion is far too broad for this sample.", "It doesn't say how people were chosen or include different villages."]
tasks:
  - id: "issues"
    text: "Find at least 3 problems."
    check: "issue_found>=3"
  - id: "plan"
    text: "Write a better sampling plan for 40 rural youth."
    check: "answer_given"
:::

:::quiz
- q: "What is a sample?"
  options: ["A smaller group you survey to learn about the population", "Everyone in the country", "A type of chart"]
  answer: "A smaller group you survey to learn about the population"
  why: "A sample represents the population."
- q: "Surveying only by WhatsApp might miss…"
  options: ["People without smartphones", "Nobody", "Only old people"]
  answer: "People without smartphones"
  why: "That's sampling bias."
- q: "What should every survey report say?"
  options: ["The sample size and how people were chosen", "Only the good results", "Nothing about the sample"]
  answer: "The sample size and how people were chosen"
  why: "Readers can judge reliability."
:::

:::tutor
Keep statistics light; the goal is awareness of bias and representativeness, not formulas. Sample size guidance is general.
:::
